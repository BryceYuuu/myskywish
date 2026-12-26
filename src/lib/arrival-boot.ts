// The static page can overlap *already permitted* location with JS download.
// No coordinates leave the callback. Only the catalogue ID reaches React.
type ArrivalWindow = Window & {
  __cityArrival?: {
    preview: () => string;
    claim: (receive: (id?: string) => void) => (() => void) | undefined;
    cancel: () => void;
  };
};

export function earlyPosterCity() {
  if (typeof window !== 'undefined') return (window as ArrivalWindow).__cityArrival?.preview();
}

export function takeEarlyArrival(receive: (id?: string) => void) {
  if (typeof window === 'undefined') return;
  return (window as ArrivalWindow).__cityArrival?.claim(receive);
}
