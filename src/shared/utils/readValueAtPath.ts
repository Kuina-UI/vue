/** Read a value inside an object, following a dotted path such as "customer.email". */
export function readValueAtPath(valueOwner: unknown, valuePath: string) {
  return valuePath.split('.').reduce<unknown>((currentOwner, propertyName) => {
    if (typeof currentOwner !== 'object' || currentOwner === null) return undefined
    return Reflect.get(currentOwner, propertyName)
  }, valueOwner)
}
