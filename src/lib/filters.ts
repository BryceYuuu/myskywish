import { DEFAULT_FILTERS, type Filters } from './types';
export function readFilters(params: URLSearchParams): Filters {
  const result = {...DEFAULT_FILTERS};
  for(const key of Object.keys(result) as (keyof Filters)[]) {const value=params.get(key);if(value!==null)result[key]=value;}
  return result;
}
export function filterParams(filters: Filters) {
  const params=new URLSearchParams();for(const [key,value] of Object.entries(filters)){if(value&&value!==DEFAULT_FILTERS[key as keyof Filters])params.set(key,value);}return params;
}
export function filterHref(path: string, filters: Filters) {const query=filterParams(filters).toString();return path+(query?'?'+query:'');}
