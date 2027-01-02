export function withLocale<Id extends string, Params extends object>(
  translate: (id: Id, params: Params) => string,
  locale: string | undefined,
): (id: Id, params: Params) => string;
