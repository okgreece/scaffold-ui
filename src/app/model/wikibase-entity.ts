export interface WikibaseEntity {
  id: string;
  // All the rest is optional, but one of labels, descriptions, aliases, claims, or sitelinks must be set
  labels?: any;
  descriptions?: any;
  aliases?: any;
  claims?: any;
  sitelinks?: any;
  clear?: boolean;

  // For convenience, the summary and baserevid can also be passed from this edit object
  summary?: string;
  baserevid?: number;
}
