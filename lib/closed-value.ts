/**
 * A member of a closed set: a frozen singleton carrying its wire value, the label a reader sees,
 * and any metadata the member owns. It is compared by identity, never by its wire string, and the
 * wire value is written only where the member is defined.
 */
export type ClosedValue<W extends string, L extends string = string, X extends object = object> = Readonly<X> & {
  readonly wire: W;
  readonly label: L;
  String(): string;
  toString(): string;
  toJSON(): W;
};

export function closed<W extends string, L extends string, X extends object = object>(
  wire: W,
  label: L,
  extra?: X,
): ClosedValue<W, L, X> {
  return Object.freeze({
    ...(extra ?? ({} as X)),
    wire,
    label,
    String: () => wire,
    toString: () => wire,
    toJSON: () => wire,
  });
}

/** The lookup a boundary parser uses: each member by its wire value, built once. */
export function byWire<V extends ClosedValue<string>>(members: readonly V[]): ReadonlyMap<string, V> {
  return new Map(members.map((member) => [member.wire, member]));
}
