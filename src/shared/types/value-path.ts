type RemainingPathDepth = [never, 0, 1, 2, 3]

type PathLeafValue = Date | readonly unknown[] | ((...callArguments: never[]) => unknown)

export type ValuePath<Value, Depth extends number = 4> = [Depth] extends [never]
  ? never
  : Value extends PathLeafValue
    ? never
    : Value extends object
      ? {
          [Key in keyof Value & string]:
            | Key
            | (NonNullable<Value[Key]> extends PathLeafValue
                ? never
                : NonNullable<Value[Key]> extends object
                  ? `${Key}.${ValuePath<NonNullable<Value[Key]>, RemainingPathDepth[Depth]>}`
                  : never)
        }[keyof Value & string]
      : never
