export interface SearchResult {
  item: {type: string; name: string; path: string[]};
}

export function rankSearchResults<T extends SearchResult>(
  results: T[],
  query: string
): T[];

export interface HighlightedResult {
  matches: {indices: [number, number][]}[];
}

export function trimHighlights<T extends HighlightedResult>(
  results: T[],
  query: string
): T[];

export function patchSearch(managerSource: string): string;

export function findSearchChunk(managerDir: string): string;

export interface DevServer {
  use(
    route: string,
    handler: (
      request: unknown,
      response: {
        setHeader(name: string, value: string): void;
        end(body: string): void;
      }
    ) => void
  ): unknown;
}

export function servePatchedSearch(
  app: DevServer,
  readManager?: () => {file: string; source: string}
): void;
