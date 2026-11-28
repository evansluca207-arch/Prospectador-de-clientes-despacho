import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  LeadStatus,
  normalizeFuente,
  normalizeLeadStatus,
  normalizePlaza,
  RadarProspect,
  sanitizeId,
  sanitizeRfc,
} from '../utils/radarData';

function prospectsPath(uid: string): string {
  return `users/${uid}/radar_prospects`;
}

export function subscribeUserRadarProspects(
  uid: string,
  onData: (prospects: RadarProspect[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = prospectsPath(uid);
  const colRef = collection(db, path);
  const q = query(colRef, where('ownerId', '==', uid));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: RadarProspect[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: String(d.id ?? docSnap.id),
          rfc: String(d.rfc ?? ''),
          razonSocial: String(d.razonSocial ?? ''),
          plaza: normalizePlaza(String(d.plaza ?? '')),
          fuente: normalizeFuente(String(d.fuente ?? '')),
          estado: normalizeLeadStatus(String(d.estado ?? 'Nuevo')),
          fechaDeteccion: String(d.fechaDeteccion ?? ''),
          detalle: String(d.detalle ?? ''),
          telefono: String(d.telefono ?? ''),
          correo: String(d.correo ?? ''),
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export async function saveRadarProspectToCloud(
  uid: string,
  prospect: RadarProspect
): Promise<void> {
  const safeId = sanitizeId(prospect.id, 0);
  const path = `${prospectsPath(uid)}/${safeId}`;
  try {
    const ref = doc(db, prospectsPath(uid), safeId);
    await setDoc(ref, {
      id: safeId,
      ownerId: uid,
      rfc: sanitizeRfc(prospect.rfc),
      razonSocial: prospect.razonSocial.trim().slice(0, 200) || 'Empresa sin nombre',
      plaza: normalizePlaza(prospect.plaza),
      fuente: normalizeFuente(prospect.fuente),
      estado: normalizeLeadStatus(prospect.estado),
      fechaDeteccion: (prospect.fechaDeteccion || new Date().toISOString().slice(0, 10)).slice(0, 32),
      detalle: prospect.detalle.slice(0, 500),
      telefono: prospect.telefono.slice(0, 30),
      correo: prospect.correo.slice(0, 160),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateRadarProspectStatusInCloud(
  uid: string,
  prospectId: string,
  estado: LeadStatus
): Promise<void> {
  const safeId = sanitizeId(prospectId, 0);
  const path = `${prospectsPath(uid)}/${safeId}`;
  try {
    const ref = doc(db, prospectsPath(uid), safeId);
    await updateDoc(ref, {
      estado: normalizeLeadStatus(estado),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteRadarProspectFromCloud(
  uid: string,
  prospectId: string
): Promise<void> {
  const safeId = sanitizeId(prospectId, 0);
  const path = `${prospectsPath(uid)}/${safeId}`;
  try {
    const ref = doc(db, prospectsPath(uid), safeId);
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
