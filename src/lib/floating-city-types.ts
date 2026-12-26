/** Art-directed coordinates in the transparent source image, not GIS geometry. */
export type FloatingBounds = { left: number; top: number; right: number; bottom: number };

export type FloatingLandmark = {
  /** Stable within this scene; no shared list of city-specific building IDs. */
  id: string;
  /** Translation key owned by the scenery UI dictionaries. */
  label: string;
  u: number;
  v: number;
  bounds: FloatingBounds;
  /** Relative to initial framing; source-aware cap is always applied. Default 2. */
  zoom?: number;
};

/** Archived relief authoring data. Rendering uses a single rigid image plane. */
export type FloatingDepthPlate = {
  /** Former depth region; overlapping feathered regions could bend buildings. */
  bounds: FloatingBounds;
  /** C2-continuous shoulder widths in normalized source coordinates. */
  featherX: number;
  featherY: number;
  /** Artistic depth in source-width units; retain a restrained -.22 … .27 range. */
  depth: number;
};

export type FloatingPalette = 'beijing' | 'coast' | 'tropical' | 'warm' | 'violet' | 'northern';

export type FloatingCityProfile = {
  id: string;
  sourceWidth: number;
  sourceHeight?: number;
  landmarks: readonly FloatingLandmark[];
  /** @deprecated Authoring archive only; never deforms the displayed city. */
  depthPlates: readonly FloatingDepthPlate[];
  /** @deprecated Authoring archive only; the renderer owns the shared plane depth. */
  baseDepth?: number;
  palette?: FloatingPalette;
  layout?: {
    /** Width as a fraction of the shared sky world. Default .72. */
    worldWidth?: number;
    /** Maximum desktop viewport coverage at initial framing. Default .88. */
    desktopCoverage?: number;
    /** Bottom of opaque artwork in its source frame. Default .91. */
    artBottom?: number;
  };
};
