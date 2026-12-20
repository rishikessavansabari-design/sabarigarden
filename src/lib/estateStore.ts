import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import type { EstateMeta, InquiryRecord, InquiryStatus, Plot, RoadSegment } from '../types/plot';
import {
  sanitizeEstateConfig,
  sanitizePlot,
  sanitizeRoadSegment,
  validateCustomPlot,
  validateEstateConfig,
  validateRoadSegment,
} from '../utils/developerValidation';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreErrors';
import {
  SABARI_PLOTS_BY_ID,
  SABARI_POLYGONS_BY_ID,
  SABARI_SURVEY_AREAS_BY_ID,
} from '../data/sabariGarden';

const PLOTS_COLLECTION = 'plots';
const ROADS_COLLECTION = 'roads';
const INQUIRIES_COLLECTION = 'inquiries';
const CONFIG_COLLECTION = 'config';

function formatTimestampIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') {
    return value;
  }
  return new Date().toISOString();
}

export async function fetchPublicEstateConfig(): Promise<EstateMeta | null> {
  const path = `${CONFIG_COLLECTION}/estate`;
  try {
    const snap = await getDoc(doc(db, CONFIG_COLLECTION, 'estate'));
    if (!snap.exists()) return null;
    const d = snap.data();
    const candidate = sanitizeEstateConfig({
      brand: String(d.brand ?? ''),
      project: String(d.project ?? ''),
      location: String(d.location ?? ''),
      heroSubtitle: String(d.heroSubtitle ?? ''),
      greenbeltAcres: Number(d.greenbeltAcres ?? 0),
      avenueWidthFt: Number(d.avenueWidthFt ?? 40),
      totalSiteAcres: Number(d.totalSiteAcres ?? 1),
      salesAddress: String(d.salesAddress ?? ''),
      contactPhone: String(d.contactPhone ?? ''),
      contactEmail: String(d.contactEmail ?? ''),
      pavilionHours: String(d.pavilionHours ?? ''),
      defaultUnit: d.defaultUnit === 'm' ? 'm' : 'ft',
    });
    if (Object.keys(validateEstateConfig(candidate)).length > 0) return null;
    return candidate;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveEstateConfig(meta: EstateMeta): Promise<EstateMeta> {
  const clean = sanitizeEstateConfig(meta);
  const errs = validateEstateConfig(clean);
  if (Object.keys(errs).length > 0) {
    throw new Error(Object.values(errs)[0]);
  }
  const path = `${CONFIG_COLLECTION}/estate`;
  try {
    await setDoc(doc(db, CONFIG_COLLECTION, 'estate'), {
      brand: clean.brand,
      project: clean.project,
      location: clean.location,
      heroSubtitle: clean.heroSubtitle,
      greenbeltAcres: clean.greenbeltAcres,
      avenueWidthFt: clean.avenueWidthFt,
      totalSiteAcres: clean.totalSiteAcres,
      salesAddress: clean.salesAddress,
      contactPhone: clean.contactPhone,
      contactEmail: clean.contactEmail,
      pavilionHours: clean.pavilionHours,
      defaultUnit: clean.defaultUnit,
      updatedAt: serverTimestamp(),
    });
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchPublicPlots(): Promise<Plot[]> {
  try {
    const q = query(collection(db, PLOTS_COLLECTION), limit(200));
    const snap = await getDocs(q);
    const items: Plot[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      const id = String(d.id ?? docSnap.id);
      const surveyed = SABARI_PLOTS_BY_ID[id];
      items.push({
        id,
        block: surveyed ? surveyed.block : d.block,
        phase: surveyed ? surveyed.phase : d.phase,
        centerXFt: surveyed ? surveyed.centerXFt : Number(d.centerXFt),
        centerZFt: surveyed ? surveyed.centerZFt : Number(d.centerZFt),
        sizeXFt: surveyed ? surveyed.sizeXFt : Number(d.sizeXFt),
        sizeZFt: surveyed ? surveyed.sizeZFt : Number(d.sizeZFt),
        frontageFt: surveyed ? surveyed.frontageFt : Number(d.frontageFt),
        depthFt: surveyed ? surveyed.depthFt : Number(d.depthFt),
        roadSide: surveyed ? surveyed.roadSide : d.roadSide,
        roadWidthFt: surveyed ? surveyed.roadWidthFt : Number(d.roadWidthFt),
        facing: surveyed ? surveyed.facing : d.facing,
        isCorner: surveyed ? surveyed.isCorner : Boolean(d.isCorner),
        isParkFacing: surveyed ? surveyed.isParkFacing : Boolean(d.isParkFacing),
        status: d.status,
        pricePerSqFt: Number(d.pricePerSqFt),
        premiumPct: Number(d.premiumPct),
        maxFar: Number(d.maxFar),
        maxStories: Number(d.maxStories),
        setbacksFt: surveyed
          ? surveyed.setbacksFt
          : {
              front: Number(d.setbacksFt?.front ?? 0),
              rear: Number(d.setbacksFt?.rear ?? 0),
              left: Number(d.setbacksFt?.left ?? 0),
              right: Number(d.setbacksFt?.right ?? 0),
            },
        elevationFt: Number(d.elevationFt),
        soilType: String(d.soilType ?? ''),
        description: String(d.description ?? ''),
        surveyAreaSqFt: SABARI_SURVEY_AREAS_BY_ID[id],
        polygonFt: SABARI_POLYGONS_BY_ID[id],
        isCommercial: id === 'A' || id === 'B',
      });
    });
    return items.sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, PLOTS_COLLECTION);
  }
}

export async function savePlot(plot: Plot, existingIds: string[], isEditing: boolean): Promise<Plot> {
  const clean = sanitizePlot(plot);
  const errs = validateCustomPlot(clean, existingIds, isEditing);
  if (Object.keys(errs).length > 0) {
    throw new Error(Object.values(errs)[0]);
  }
  const path = `${PLOTS_COLLECTION}/${clean.id}`;
  try {
    await setDoc(doc(db, PLOTS_COLLECTION, clean.id), {
      id: clean.id,
      block: clean.block,
      phase: clean.phase,
      centerXFt: clean.centerXFt,
      centerZFt: clean.centerZFt,
      sizeXFt: clean.sizeXFt,
      sizeZFt: clean.sizeZFt,
      frontageFt: clean.frontageFt,
      depthFt: clean.depthFt,
      roadSide: clean.roadSide,
      roadWidthFt: clean.roadWidthFt,
      facing: clean.facing,
      isCorner: clean.isCorner,
      isParkFacing: clean.isParkFacing,
      status: clean.status,
      pricePerSqFt: clean.pricePerSqFt,
      premiumPct: clean.premiumPct,
      maxFar: clean.maxFar,
      maxStories: clean.maxStories,
      setbacksFt: clean.setbacksFt,
      elevationFt: clean.elevationFt,
      soilType: clean.soilType,
      description: clean.description,
      updatedAt: serverTimestamp(),
    });
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePlotById(plotId: string): Promise<void> {
  const path = `${PLOTS_COLLECTION}/${plotId}`;
  try {
    await deleteDoc(doc(db, PLOTS_COLLECTION, plotId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchPublicRoads(): Promise<RoadSegment[]> {
  try {
    const q = query(collection(db, ROADS_COLLECTION), limit(100));
    const snap = await getDocs(q);
    const items: RoadSegment[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      const candidate = sanitizeRoadSegment({
        id: String(d.id ?? docSnap.id),
        name: String(d.name ?? ''),
        centerXFt: Number(d.centerXFt),
        centerZFt: Number(d.centerZFt),
        lengthFt: Number(d.lengthFt),
        widthFt: Number(d.widthFt),
        orientation: d.orientation === 'north-south' ? 'north-south' : 'east-west',
      });
      if (Object.keys(validateRoadSegment(candidate, [], true)).length === 0) {
        items.push(candidate);
      }
    });
    return items.sort((a, b) => a.name.localeCompare(b.name));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ROADS_COLLECTION);
  }
}

export async function saveRoad(
  road: RoadSegment,
  existingIds: string[],
  isEditing: boolean,
): Promise<RoadSegment> {
  const clean = sanitizeRoadSegment(road);
  const errs = validateRoadSegment(clean, existingIds, isEditing);
  if (Object.keys(errs).length > 0) {
    throw new Error(Object.values(errs)[0]);
  }
  const path = `${ROADS_COLLECTION}/${clean.id}`;
  try {
    await setDoc(doc(db, ROADS_COLLECTION, clean.id), {
      id: clean.id,
      name: clean.name,
      centerXFt: clean.centerXFt,
      centerZFt: clean.centerZFt,
      lengthFt: clean.lengthFt,
      widthFt: clean.widthFt,
      orientation: clean.orientation,
      updatedAt: serverTimestamp(),
    });
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteRoadById(roadId: string): Promise<void> {
  const path = `${ROADS_COLLECTION}/${roadId}`;
  try {
    await deleteDoc(doc(db, ROADS_COLLECTION, roadId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedRoadsToFirestore(
  roads: RoadSegment[],
  existingRoadIdsToDelete?: string[],
): Promise<void> {
  try {
    const batch = writeBatch(db);
    const nextIds = new Set(roads.map((r) => r.id));
    if (existingRoadIdsToDelete) {
      for (const oldId of existingRoadIdsToDelete) {
        if (!nextIds.has(oldId)) {
          batch.delete(doc(db, ROADS_COLLECTION, oldId));
        }
      }
    }
    for (const rawRoad of roads) {
      const clean = sanitizeRoadSegment(rawRoad);
      batch.set(doc(db, ROADS_COLLECTION, clean.id), {
        ...clean,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, ROADS_COLLECTION);
  }
}

export async function seedPlanToFirestore(
  plots: Plot[],
  estateMeta?: EstateMeta,
  existingPlotIdsToDelete?: string[],
  roads?: RoadSegment[],
  existingRoadIdsToDelete?: string[],
): Promise<void> {
  try {
    const batch = writeBatch(db);
    if (estateMeta) {
      const cleanMeta = sanitizeEstateConfig(estateMeta);
      batch.set(doc(db, CONFIG_COLLECTION, 'estate'), {
        ...cleanMeta,
        updatedAt: serverTimestamp(),
      });
    }
    const nextIds = new Set(plots.map((p) => p.id));
    if (existingPlotIdsToDelete) {
      for (const oldId of existingPlotIdsToDelete) {
        if (!nextIds.has(oldId)) {
          batch.delete(doc(db, PLOTS_COLLECTION, oldId));
        }
      }
    }
    for (const rawPlot of plots) {
      const clean = sanitizePlot(rawPlot);
      batch.set(doc(db, PLOTS_COLLECTION, clean.id), {
        id: clean.id,
        block: clean.block,
        phase: clean.phase,
        centerXFt: clean.centerXFt,
        centerZFt: clean.centerZFt,
        sizeXFt: clean.sizeXFt,
        sizeZFt: clean.sizeZFt,
        frontageFt: clean.frontageFt,
        depthFt: clean.depthFt,
        roadSide: clean.roadSide,
        roadWidthFt: clean.roadWidthFt,
        facing: clean.facing,
        isCorner: clean.isCorner,
        isParkFacing: clean.isParkFacing,
        status: clean.status,
        pricePerSqFt: clean.pricePerSqFt,
        premiumPct: clean.premiumPct,
        maxFar: clean.maxFar,
        maxStories: clean.maxStories,
        setbacksFt: clean.setbacksFt,
        elevationFt: clean.elevationFt,
        soilType: clean.soilType,
        description: clean.description,
        updatedAt: serverTimestamp(),
      });
    }
    if (roads) {
      const nextRoadIds = new Set(roads.map((r) => r.id));
      if (existingRoadIdsToDelete) {
        for (const oldRoadId of existingRoadIdsToDelete) {
          if (!nextRoadIds.has(oldRoadId)) {
            batch.delete(doc(db, ROADS_COLLECTION, oldRoadId));
          }
        }
      }
      for (const rawRoad of roads) {
        const cleanRoad = sanitizeRoadSegment(rawRoad);
        batch.set(doc(db, ROADS_COLLECTION, cleanRoad.id), {
          ...cleanRoad,
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, PLOTS_COLLECTION);
  }
}

export async function submitPublicInquiry(record: InquiryRecord): Promise<InquiryRecord> {
  const path = `${INQUIRIES_COLLECTION}/${record.id}`;
  try {
    const cleanPayload = {
      id: record.id.trim().slice(0, 32),
      fullName: record.fullName.trim().slice(0, 100),
      email: record.email.trim().slice(0, 120),
      phone: record.phone.trim().slice(0, 32),
      plotId: record.plotId.trim().slice(0, 24),
      preferredDate: record.preferredDate.trim().slice(0, 16),
      notes: record.notes.trim().slice(0, 600),
      status: 'new' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, INQUIRIES_COLLECTION, cleanPayload.id), cleanPayload);
    return {
      ...record,
      status: 'new',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchInquiriesForOwner(): Promise<InquiryRecord[]> {
  try {
    const q = query(
      collection(db, INQUIRIES_COLLECTION),
      orderBy('createdAt', 'desc'),
      limit(100),
    );
    const snap = await getDocs(q);
    const items: InquiryRecord[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      items.push({
        id: String(d.id ?? docSnap.id),
        fullName: String(d.fullName ?? ''),
        email: String(d.email ?? ''),
        phone: String(d.phone ?? ''),
        plotId: String(d.plotId ?? ''),
        preferredDate: String(d.preferredDate ?? ''),
        notes: String(d.notes ?? ''),
        status: (d.status as InquiryStatus) ?? 'new',
        createdAt: formatTimestampIso(d.createdAt),
      });
    });
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, INQUIRIES_COLLECTION);
  }
}

export async function updateInquiryStatus(inquiryId: string, status: InquiryStatus): Promise<void> {
  const path = `${INQUIRIES_COLLECTION}/${inquiryId}`;
  try {
    await updateDoc(doc(db, INQUIRIES_COLLECTION, inquiryId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteInquiryById(inquiryId: string): Promise<void> {
  const path = `${INQUIRIES_COLLECTION}/${inquiryId}`;
  try {
    await deleteDoc(doc(db, INQUIRIES_COLLECTION, inquiryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function formatAuthErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before completing Google login. Click "Continue with Google" to try again.';
    case 'auth/cancelled-popup-request':
      return 'Another sign-in popup was already opened. Please try again.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Allow popups for this site and try again.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized for Google Sign-In in Firebase Console (Authentication → Settings → Authorized domains).';
    case 'auth/operation-not-allowed':
      return 'Google Sign-In is not enabled in Firebase Authentication. Enable the Google provider in Firebase Console.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email using a different sign-in method.';
    case 'auth/network-request-failed':
      return 'Network error while contacting Google. Check your connection and try again.';
    default:
      return error instanceof Error ? error.message : 'Unable to sign in with Google. Please try again.';
  }
}
