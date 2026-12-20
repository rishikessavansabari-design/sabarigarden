import type { MasterplanZone, Plot, RoadSegment } from '../types/plot';
import { getRoadBoundsFt } from '../utils/plotMath';
import {
  CENTRAL_PARK_ZONE,
  SABARI_ESTATE_META,
  SABARI_PLOTS,
  SABARI_ROADS,
} from './sabariGarden';

export { CENTRAL_PARK_ZONE };

export const DEFAULT_ROADS: RoadSegment[] = SABARI_ROADS;

export const ROAD_ZONES: MasterplanZone[] = DEFAULT_ROADS.map(getRoadBoundsFt);

export const ESTATE_META = SABARI_ESTATE_META;

export const PLOTS: Plot[] = SABARI_PLOTS;
