export interface GameMedia {
  id: number;
  type: "image" | "video";
  src: string;
  thumbnail: string;
}

export interface SystemSpecs {
  os: string;
  processor: string;
  memory: string;
  graphics: string;
  storage: string;
  directX?: string;
}

export interface GameDetailsInfo {
  slug: string;

  developer: string;
  publisher: string;
  releaseDate: string;

  rating?: number;
  ageRating?: string;

  logo?: string;
  keyArt?: string;

  about: string;
  sourceUrl?: string;
  editions?: { title: string; kind: "Edition" | "Add-on"; description: string }[];

  media: GameMedia[];

  requirements?: {
    minimum: SystemSpecs;
    recommended: SystemSpecs;
  };

  languages?: string[];
}
