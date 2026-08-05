import type { Point } from '../core/binarize';
import type { LoadedImage } from '../utils/imageLoader';
import type { TraceSettings } from '../utils/storage';

/** Состояние сессии студии (в памяти вкладки) */
export interface StudioSession {
  image: LoadedImage | null;
  contours: Point[][];
  svg: string;
  svgPreview: string;
  width: number;
  height: number;
  settings: TraceSettings | null;
}

const session: StudioSession = {
  image: null,
  contours: [],
  svg: '',
  svgPreview: '',
  width: 0,
  height: 0,
  settings: null,
};

export function getSession(): StudioSession {
  return session;
}

export function setSessionTrace(data: {
  image: LoadedImage;
  contours: Point[][];
  svg: string;
  svgPreview: string;
  width: number;
  height: number;
  settings: TraceSettings;
}): void {
  session.image = data.image;
  session.contours = data.contours.map((c) => c.map((p) => ({ ...p })));
  session.svg = data.svg;
  session.svgPreview = data.svgPreview;
  session.width = data.width;
  session.height = data.height;
  session.settings = { ...data.settings };
}

export function setSessionContours(
  contours: Point[][],
  svg: string,
  svgPreview: string,
): void {
  session.contours = contours.map((c) => c.map((p) => ({ ...p })));
  session.svg = svg;
  session.svgPreview = svgPreview;
}

export function hasEditableContours(): boolean {
  return session.contours.length > 0;
}
