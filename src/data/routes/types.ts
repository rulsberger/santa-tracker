/** A progress segment: a chainage range (metres from the route start) on one street. */
export interface RouteSegment {
  id: string;
  street: string;
  startM: number;
  endM: number;
}
