import { getAdminFirestore } from 'libs/firebaseAdmin';
import { docToServerBurger, type ServerBurger } from 'utils/serverBurger';

/** Every review, reading only the given fields. Server only. */
export async function fetchAllReviewsAdmin(
  fields: readonly (keyof ServerBurger)[]
): Promise<ServerBurger[]> {
  const snapshot = await getAdminFirestore()
    .collection('burgers')
    .select(...fields)
    .get();
  return snapshot.docs.map((doc) => docToServerBurger(doc.id, doc.data()));
}
