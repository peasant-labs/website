#!/usr/bin/env bash
#
# peasant installer — served at https://peasantlabs.org/install
#
#   curl -fsSL https://peasantlabs.org/install | bash
#   curl -fsSL https://peasantlabs.org/install | bash -s -- --kickstart
#
# Says what it is about to do and waits for a yes before doing any of it. Then
# downloads the release build for this machine, verifies it against the
# release's own checksums.txt, and installs it to ~/.local/bin. It never
# escalates. Where PATH needs a line added, the plan names the shell profile
# before it asks, and the yes covers it; an install without the prompt prints
# the line instead. At the end it offers to open setup.
#
# On Windows it runs from Git Bash, MSYS2 or Cygwin and installs the native
# build: peasant.exe, into %USERPROFILE%\.local\bin — the folder install.ps1
# uses — so both installers manage the one binary.
#
#   PEASANT_YES=1        install without the prompt (for CI and scripts)
#   PEASANT_VERSION=vX   install a specific release instead of the newest
#
# The whole script is a set of functions with `main` called on the very last
# line. Piped into a shell, a script executes whatever bytes have arrived — so a
# connection that drops midway through would otherwise run half an install. This
# way a truncated transfer defines some functions and does nothing at all.

set -euo pipefail

REPO="peasant-labs/peasant"
BIN="peasant"
# Both set in `main` once the system is known: Windows names the binary
# peasant.exe and roots the folder at USERPROFILE rather than the shell's HOME.
BIN_DIR=""
EXE="$BIN"

# Global rather than a local of `main`: the cleanup trap runs after `main` has
# returned and its locals are gone, so a local here would leave the trap reading
# an unset name — an "unbound variable" error on the way out of a good install,
# and a temp directory left behind every time.
WORK_DIR=""
RUN_KICKSTART=0

# The shell profile that gets the PATH line, or empty when none is needed or
# none is known. Set by `find_profile`.
PROFILE=""
# 1 once a person at a terminal has said yes.
ASKED=0

# Colour and the two marks, on a terminal only. NO_COLOR turns colour off.
BOLD="" DIM="" GREEN="" ACCENT="" RESET=""
if [ -t 1 ] && [ -z "${NO_COLOR:-}" ] && [ "${TERM:-dumb}" != "dumb" ]; then
  BOLD=$'\033[1m' DIM=$'\033[2m' GREEN=$'\033[32m' ACCENT=$'\033[33m' RESET=$'\033[0m'
fi

say() { printf '%s\n' "$*"; }
err() { printf '%s\n' "$*" >&2; }

need() {
  command -v "$1" >/dev/null 2>&1 || {
    err "peasant: $1 is required but was not found on PATH"
    exit 1
  }
}

detect_os() {
  case "$(uname -s)" in
    Linux) printf 'linux' ;;
    Darwin) printf 'darwin' ;;
    # Git Bash, MSYS2 and Cygwin all report a Windows kernel here. They get the
    # native Windows build, not a linux tarball: WSL is the place for that, and
    # WSL reports Linux.
    MINGW* | MSYS* | CYGWIN*) printf 'windows' ;;
    *)
      err "peasant: unsupported operating system: $(uname -s)"
      err "peasant publishes linux, macOS and Windows builds - see https://peasantlabs.org"
      exit 1
      ;;
  esac
}

detect_arch() {
  case "$(uname -m)" in
    x86_64 | amd64) printf 'amd64' ;;
    aarch64 | arm64) printf 'arm64' ;;
    *)
      err "peasant: unsupported architecture: $(uname -m)"
      err "peasant publishes amd64 and arm64 builds"
      exit 1
      ;;
  esac
}

# Windows ships a zip, which Git Bash's GNU tar cannot open. `unzip` comes with
# Git for Windows; failing that, Windows 10 and later carry their own tar.exe —
# bsdtar, which reads zip — under System32. Prints the tool it settled on, or
# nothing when there is none, so the check runs before the plan is shown.
windows_tar() {
  local sysroot="${SYSTEMROOT:-C:\\Windows}" root
  # SYSTEMROOT is a Windows path. Bash accepts it with forward slashes, and
  # asking the shell where that folder is hands back its own spelling of it
  # (/c/Windows in Git Bash and MSYS2, /cygdrive/c/Windows in Cygwin).
  root="$(cd "${sysroot//\\//}" 2>/dev/null && pwd || true)"
  [ -n "$root" ] && [ -x "${root}/System32/tar.exe" ] && printf '%s' "${root}/System32/tar.exe"
}

zip_tool() {
  if command -v unzip >/dev/null 2>&1; then
    printf 'unzip'
  else
    windows_tar || true
  fi
}

# Unpack the downloaded archive into the work directory.
unpack() {
  local archive="$1" dir="$2" tool="$3"
  case "$archive" in
    *.zip)
      if [ "$tool" = "unzip" ]; then
        unzip -q -o "$archive" -d "$dir"
      else
        # tar.exe is a Windows program and does not know this shell's /tmp, so
        # it runs inside the work directory and is given the file's bare name.
        (cd "$dir" && "$tool" -xf "${archive##*/}")
      fi
      ;;
    *) tar -xzf "$archive" -C "$dir" ;;
  esac
}

# The newest release tag.
#
# /releases/latest redirects to /releases/tag/<tag>, which costs one HEAD and is
# not rate limited — but GitHub excludes pre-releases from it, so while peasant
# is on release candidates that redirect lands on the releases index instead.
# The API lists pre-releases, newest first, so it is the fallback. It allows 60
# unauthenticated requests per hour per IP, which is why it is not the default.
latest_tag() {
  local url
  url="$(curl -fsSLI -o /dev/null -w '%{url_effective}' \
    "https://github.com/${REPO}/releases/latest" 2>/dev/null || true)"

  case "$url" in
    */releases/tag/*)
      printf '%s' "${url##*/tag/}"
      return 0
      ;;
  esac

  # shellcheck disable=SC2337 # the caller keeps the tag even if curl was cut short
  curl -fsSL "https://api.github.com/repos/${REPO}/releases" 2>/dev/null |
    grep -m1 '"tag_name"' |
    sed -E 's/.*"tag_name"[[:space:]]*:[[:space:]]*"([^"]+)".*/\1/'
}

# A path the way a person writes it, with ~ for their home.
short() {
  # shellcheck disable=SC2088 # shown to the person, never used as a path
  case "$1" in
    "$HOME"/*) printf '~/%s' "${1#"$HOME"/}" ;;
    *) printf '%s' "$1" ;;
  esac
}

# The line that puts the install folder on PATH, for a POSIX shell profile.
# shellcheck disable=SC2016 # the profile expands it, not this script
PATH_LINE='export PATH="$HOME/.local/bin:$PATH"'

# Which profile a new terminal reads, when the folder is not on PATH yet. Only
# zsh and bash are named: any other shell gets the line printed instead.
find_profile() {
  local os="$1"
  PROFILE=""
  [ "$os" = "windows" ] && return 0
  on_path && return 0
  case "${SHELL:-}" in
    */zsh) PROFILE="${ZDOTDIR:-$HOME}/.zshrc" ;;
    */bash)
      PROFILE="${HOME}/.bashrc"
      # A macOS terminal starts bash as a login shell, which skips .bashrc and
      # reads the first of these that exists. A new .bash_profile in front of a
      # .profile would switch off everything the person keeps there.
      if [ "$os" = "darwin" ]; then
        for PROFILE in "${HOME}/.bash_profile" "${HOME}/.bash_login" "${HOME}/.profile"; do
          [ -f "$PROFILE" ] && return 0
        done
        PROFILE="${HOME}/.bash_profile"
      fi
      ;;
  esac
}

# The profile changes only on a person's yes, never under PEASANT_YES=1.
edits_profile() { [ -n "$PROFILE" ] && [ "${PEASANT_YES:-}" != "1" ]; }

on_path() {
  case ":${PATH}:" in *":${BIN_DIR}:"*) return 0 ;; *) return 1 ;; esac
}

# Everything that is about to happen, before any of it does. Reading a plan is
# the only way to consent to one, and an installer that has already started is
# not asking.
show_plan() {
  local tag="$1" os="$2" arch="$3" verb="$4"
  local change=""
  edits_profile && change=", and one line in $(short "$PROFILE")"

  say ""
  say "  ${BOLD}${verb} peasant ${tag}${RESET} for ${os}/${arch}"
  say ""
  say "  from github.com/${REPO}, checked against its checksums"
  say "  to $(short "$BIN_DIR")${change}"
  [ "$RUN_KICKSTART" = "1" ] && say "  then set up peasant here. nothing is published during setup."
  say ""
}

# Every step with its full addresses, for the person who asks.
show_details() {
  local asset="$1" url="$2" sums_url="$3"

  say ""
  say "  ${BOLD}every step${RESET}"
  say ""
  say "  1. download   ${asset}"
  say "                ${url}"
  say "                into ${TMPDIR:-/tmp}, removed when done"
  say "  2. verify     sha256 against checksums.txt from the same release"
  say "                ${sums_url}"
  say "  3. install    ${BIN_DIR}/${EXE}"
  if edits_profile; then
    say "  4. PATH       adds one line to ${PROFILE}"
    say "                ${PATH_LINE}"
  fi
  say ""
}

# A yes, from the person at the keyboard.
#
# stdin is the script itself when this is piped into bash, so the answer has to
# come from the terminal directly. When there is no terminal — CI, a nested
# pipe, a cron job — there is nobody to ask, so it stops rather than assuming
# consent it never got. `-t 1` is the signal: piping the script in leaves stdin
# a pipe but stdout still a terminal.
confirm() {
  local asset="$1" url="$2" sums_url="$3"
  if [ "${PEASANT_YES:-}" = "1" ]; then
    show_details "$asset" "$url" "$sums_url"
    say "  continuing without asking (PEASANT_YES=1)"
    say ""
    return 0
  fi

  if [ ! -t 1 ] || [ ! -r /dev/tty ]; then
    err "  no terminal to ask for confirmation, so nothing was changed."
    err "  re-run with PEASANT_YES=1 to install without the prompt."
    exit 1
  fi

  local reply=""
  while :; do
    printf '  continue? [y/N, d for details] '
    read -r reply < /dev/tty || true
    case "$reply" in
      y | Y | yes | YES)
        ASKED=1
        say ""
        return 0
        ;;
      d | D) show_details "$asset" "$url" "$sums_url" ;;
      *)
        say ""
        say "  nothing was changed."
        exit 0
        ;;
    esac
  done
}

# Refuse to install anything whose hash we have not matched against the one
# published alongside it. HTTPS covers the hop; this covers the artifact.
verify() {
  # The checksum URL arrives as an argument rather than being rebuilt here: the
  # plan showed the user an address, and this is the code that has to fetch that
  # exact one. Two constructions of the same URL are two things to keep in step.
  local dir="$1" asset="$2" tag="$3" sums_url="$4"
  local sums="${dir}/checksums.txt" want got

  curl -fsSL "$sums_url" -o "$sums" || {
    err "peasant: could not download checksums.txt for ${tag}"
    err "refusing to install an unverified binary"
    exit 1
  }

  # goreleaser writes "<sha256>  <filename>"; compare the name as a whole field
  # rather than as a pattern, since it is full of regex metacharacters. The
  # leading "*" is sha256sum's binary-mode marker — not what goreleaser emits,
  # but cheap to tolerate and otherwise a silent no-match.
  want="$(awk -v want="$asset" \
    '{ name = $2; sub(/^\*/, "", name); if (name == want) print $1 }' "$sums")"
  [ -n "$want" ] || {
    err "peasant: checksums.txt for ${tag} does not list ${asset}"
    exit 1
  }

  if command -v sha256sum >/dev/null 2>&1; then
    got="$(sha256sum "${dir}/${asset}" | awk '{ print $1 }')"
  elif command -v shasum >/dev/null 2>&1; then
    got="$(shasum -a 256 "${dir}/${asset}" | awk '{ print $1 }')"
  else
    err "peasant: no sha256sum or shasum available to verify the download"
    exit 1
  fi

  [ "$want" = "$got" ] || {
    err "peasant: checksum mismatch for ${asset}"
    err "  expected ${want}"
    err "  got      ${got}"
    exit 1
  }

  printf '%s' "$got"
}

# A bash shell on Windows and the Windows PATH are two different lists: the
# shell builds its own from the Windows one when it starts. So the hint covers
# both — the shell line for this terminal, and the PowerShell line install.ps1
# prints for every other window. Neither is run for you.
show_windows_path() {
  # BIN_DIR is always USERPROFILE\.local\bin, so the Windows spelling is built
  # from USERPROFILE itself rather than converted back from the shell's path.
  local win_dir="${USERPROFILE//\//\\}\\.local\\bin"

  say "  ${BIN_DIR} is not on your PATH yet."
  say "  for PowerShell, cmd and new windows, run this in PowerShell:"
  say ""
  say "      [Environment]::SetEnvironmentVariable('Path', [Environment]::GetEnvironmentVariable('Path', 'User') + ';${win_dir}', 'User')"
  say ""
  say "  and for this shell, now:"
  say ""
  say "      export PATH=\"${BIN_DIR}:\$PATH\""
}

# One finished step: what was done, then the detail.
step_done() { printf '  %s✓%s %-26s%s%s%s\n' "$GREEN" "$RESET" "$1" "$DIM" "$2" "$RESET"; }

# Add the PATH line to the profile the plan named. A profile that already puts
# the folder on PATH is left alone: the person or an earlier install did it.
add_to_path() {
  if [ -f "$PROFILE" ] && grep -Eq '^[^#]*PATH.*\.local/bin' "$PROFILE"; then
    step_done "on your PATH" "$(short "$PROFILE") already has the line"
    return 0
  fi
  if printf '\n# peasant\n%s\n' "$PATH_LINE" 2>/dev/null >> "$PROFILE"; then
    step_done "added to your PATH" "new terminals will find peasant"
    return 0
  fi
  return 1
}

# What a person adds by hand when this script did not.
show_path_hint() {
  local os="$1"
  if [ "$os" = "windows" ]; then
    say ""
    show_windows_path
    return 0
  fi
  say ""
  say "  $(short "$BIN_DIR") is not on your PATH yet."
  if [ -n "$PROFILE" ]; then
    say "  add this line to $(short "$PROFILE"):"
  else
    say "  add this line to your shell configuration file:"
  fi
  say ""
  say "      ${PATH_LINE}"
}

show_result() {
  local sum="$1" size="$2" os="$3"

  step_done "downloaded and verified" "sha256 ${sum:0:16}…"
  step_done "installed" "$(short "${BIN_DIR}/${EXE}")${size:+  ${size}}"
  if ! on_path; then
    if [ "$ASKED" != "1" ] || [ -z "$PROFILE" ] || ! add_to_path; then
      show_path_hint "$os"
    fi
  fi
  say ""
}

# The command that finds this install from the terminal the person is in, which
# does not read the new PATH line until it is reopened.
run_as() { if on_path; then printf '%s' "$BIN"; else short "${BIN_DIR}/${EXE}"; fi; }

# Drop what was typed while the download ran, so a stray enter does not answer
# a question that was not on the screen yet.
drop_typed_input() {
  stty -icanon -echo min 0 time 0 < /dev/tty 2>/dev/null || return 0
  dd bs=1024 count=1 < /dev/tty >/dev/null 2>&1 || true
  stty "$1" < /dev/tty 2>/dev/null || true
}

# Setup, in the browser or here. One row is marked; the arrows move the mark
# and enter takes it. Sets CHOICE to browser, terminal or later.
CHOICE=""
choose_setup() {
  local at=0 key rest row mark terminal=""
  local rows=(
    "open setup in your browser"
    "set up here in the terminal"
    "not now"
  )
  if command -v stty >/dev/null 2>&1 && terminal="$(stty -g < /dev/tty 2>/dev/null)"; then
    # ctrl+c inside a silent read would leave the terminal without echo.
    # shellcheck disable=SC2064 # the settings of now are the ones to restore
    trap "stty '$terminal' < /dev/tty 2>/dev/null; exit 130" INT
    drop_typed_input "$terminal"
  fi
  say "  ${BOLD}next step: set up peasant.${RESET} nothing is published during setup."
  say ""
  while :; do
    for row in 0 1 2; do
      mark="    ${rows[$row]}"
      [ "$row" = "$at" ] && mark="  ${ACCENT}${BOLD}› ${rows[$row]}${RESET}    ${DIM}enter${RESET}"
      printf '\033[2K%s\n' "$mark"
    done
    IFS= read -rsn1 key < /dev/tty || { CHOICE="later"; return 0; }
    case "$key" in
      "")
        case "$at" in 0) CHOICE="browser" ;; 1) CHOICE="terminal" ;; *) CHOICE="later" ;; esac
        say ""
        return 0
        ;;
      $'\033')
        # An arrow is escape, a bracket and a letter. bash 3.2 has whole-second
        # timeouts only, so a lone escape waits one.
        rest=""
        IFS= read -rsn2 -t 1 rest < /dev/tty || true
        case "$rest" in
          "[A" | "OA") at=$(((at + 2) % 3)) ;;
          "[B" | "OB") at=$(((at + 1) % 3)) ;;
          "") CHOICE="later"; say ""; return 0 ;;
        esac
        ;;
      k) at=$(((at + 2) % 3)) ;;
      j) at=$(((at + 1) % 3)) ;;
      q) CHOICE="later"; say ""; return 0 ;;
    esac
    printf '\033[3A'
  done
}

main() {
  while [ "$#" -gt 0 ]; do
    case "$1" in
      --kickstart) RUN_KICKSTART=1 ;;
      *) err "peasant: unknown installer option: $1"; exit 2 ;;
    esac
    shift
  done
  if [ "$RUN_KICKSTART" = "1" ] && { [ ! -t 1 ] || [ ! -r /dev/tty ]; }; then
    err "peasant: --kickstart needs an interactive terminal; nothing was changed"
    exit 1
  fi

  need curl
  need uname

  local os arch tag version asset url sums_url verb sum size home ext tool=""
  os="$(detect_os)"
  arch="$(detect_arch)"

  if [ "$os" = "windows" ]; then
    # Windows amd64 is the only native build; Arm Windows runs it under
    # emulation, as install.ps1 does.
    arch="amd64"
    EXE="${BIN}.exe"
    ext="zip"
    [ -n "${USERPROFILE:-}" ] || {
      err "peasant: USERPROFILE is not set, so there is no Windows home to install into"
      exit 1
    }
    # USERPROFILE, not HOME: MSYS2 and Cygwin keep a home of their own
    # (C:\msys64\home\you), and a binary there is one install.ps1, PowerShell
    # and `peasant upgrade` would never see. USERPROFILE is a Windows path; the
    # shell enters it with forward slashes and reports the folder in its own
    # spelling, which is the one PATH and every command below need.
    home="$(cd "${USERPROFILE//\\//}" 2>/dev/null && pwd)" || {
      err "peasant: could not open USERPROFILE (${USERPROFILE}) from this shell, so there is no Windows home to install into"
      exit 1
    }
    tool="$(zip_tool)"
    [ -n "$tool" ] || {
      err "peasant: unpacking the Windows build needs unzip or Windows' own tar.exe, and neither was found"
      err "install unzip (Git for Windows includes it), or use PowerShell:"
      err ""
      err "    irm https://peasantlabs.org/install.ps1 | iex"
      exit 1
    }
  else
    need tar
    ext="tar.gz"
    home="$HOME"
  fi
  BIN_DIR="${home}/.local/bin"

  # `|| true` is load-bearing. Under `set -e`, a command substitution that fails
  # inside an assignment exits the shell then and there — so when GitHub 404s a
  # private repo, rate limits us, or is simply unreachable, the script would die
  # silently on this line and never reach the message below it.
  if [ -n "${PEASANT_VERSION:-}" ]; then
    tag="$PEASANT_VERSION"
  else
    tag="$(latest_tag || true)"
  fi

  [ -n "$tag" ] || {
    err "peasant: could not determine the latest release of ${REPO}"
    err "check your connection and try again, or choose a version from"
    err "https://github.com/${REPO}/releases and set PEASANT_VERSION to it"
    exit 1
  }

  # Release tags carry a leading v; the asset filenames do not.
  version="${tag#v}"
  asset="${BIN}_${version}_${os}_${arch}.${ext}"
  url="https://github.com/${REPO}/releases/download/${tag}/${asset}"
  sums_url="https://github.com/${REPO}/releases/download/${tag}/checksums.txt"

  # Say "update" when there is something there to replace, so an upgrade never
  # looks like a first install.
  if [ -e "${BIN_DIR}/${EXE}" ]; then verb="update"; else verb="install"; fi

  find_profile "$os"
  show_plan "$tag" "$os" "$arch" "$verb"
  confirm "$asset" "$url" "$sums_url"

  WORK_DIR="$(mktemp -d)"
  trap 'rm -rf "${WORK_DIR:-}"' EXIT

  [ "$ASKED" = "1" ] || say "  downloading…"
  curl -fsSL "$url" -o "${WORK_DIR}/${asset}" || {
    err "peasant: could not download ${asset}"
    err "  ${url}"
    err "if the release is not public yet, this is expected — try again shortly"
    exit 1
  }

  sum="$(verify "$WORK_DIR" "$asset" "$tag" "$sums_url")"

  unpack "${WORK_DIR}/${asset}" "$WORK_DIR" "$tool"
  [ -f "${WORK_DIR}/${EXE}" ] || {
    err "peasant: the archive did not contain a ${EXE} binary"
    exit 1
  }

  mkdir -p "$BIN_DIR"
  # Windows will not overwrite an executable that is running, and says only
  # "permission denied" — so name the likely cause.
  install -m 755 "${WORK_DIR}/${EXE}" "${BIN_DIR}/${EXE}" 2>/dev/null ||
    { cp "${WORK_DIR}/${EXE}" "${BIN_DIR}/${EXE}" && chmod 755 "${BIN_DIR}/${EXE}"; } || {
    err "peasant: could not write ${BIN_DIR}/${EXE}"
    [ "$os" = "windows" ] && err "if peasant is running, stop it and run the installer again"
    exit 1
  }

  size="$(du -h "${BIN_DIR}/${EXE}" 2>/dev/null | awk '{ print $1 }' || true)"
  show_result "$sum" "$size" "$os"
  if [ "$RUN_KICKSTART" = "1" ]; then
    CHOICE="terminal"
  elif [ "$ASKED" = "1" ] && [ "${TERM:-dumb}" != "dumb" ]; then
    choose_setup
    trap - INT
  else
    CHOICE="later"
  fi
  # Setup talks to the person, so it gets the terminal: this script's own
  # standard input is the download that is still being read.
  case "$CHOICE" in
    # The server stays in this window until ctrl+c. A first run opens on setup.
    browser)
      "${BIN_DIR}/${EXE}" web start </dev/tty >/dev/tty 2>&1 || {
        local code=$?
        if [ "$verb" = "update" ]; then
          err ""
          err "  peasant is updated. if the older version is still running, stop it and start the new one:"
          err ""
          err "      $(run_as) web stop"
          err "      $(run_as) web start"
        fi
        exit "$code"
      }
      ;;
    terminal) "${BIN_DIR}/${EXE}" kickstart </dev/tty >/dev/tty 2>&1 ;;
    *)
      say "  set up peasant when you are ready:"
      say ""
      say "      ${BOLD}$(run_as) kickstart${RESET}"
      say ""
      ;;
  esac
}

main "$@"
