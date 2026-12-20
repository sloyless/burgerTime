import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { doc, onSnapshot } from 'firebase/firestore';

import BurgerEditForm from 'components/BurgerEditForm';
import Button from 'components/Button';
import { database } from 'utils/firebase';
import type { Burger } from 'utils/types';

type Props = {
  burgerId: string;
  isEditing: boolean;
  onEditingChange: (isEditing: boolean) => void;
  onLiveBurger: (burger: Burger) => void;
  slug: string;
};

/**
 * Edit button and form. The page itself can be a couple of minutes old, so
 * editing waits for the current version from Firestore.
 */
function BurgerAdminControls({
  burgerId,
  isEditing,
  onEditingChange,
  onLiveBurger,
  slug,
}: Readonly<Props>) {
  const router = useRouter();
  const [latest, setLatest] = useState<Burger | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [editBaseline, setEditBaseline] = useState<Burger | null>(null);

  useEffect(
    () =>
      onSnapshot(
        doc(database, 'burgers', burgerId),
        (snapshot) => {
          if (!snapshot.exists()) {
            setLatest(null);
            setProblem(
              snapshot.metadata.fromCache
                ? "Can't edit right now: the latest version didn't load."
                : 'This review has been deleted.'
            );
            return;
          }
          const burger = { ...(snapshot.data() as Burger), id: snapshot.id };
          setLatest(burger);
          setProblem(null);
          onLiveBurger(burger);
        },
        (error) => {
          console.error('Failed to load the latest review:', error);
          setLatest(null);
          setProblem("Can't edit right now: the latest version didn't load.");
        }
      ),
    [burgerId, onLiveBurger]
  );

  function closeEdit() {
    setEditBaseline(null);
    onEditingChange(false);
  }

  function handleSaved(savedSlug: string) {
    closeEdit();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (savedSlug && savedSlug !== slug) {
      void router.replace(`/burger/${savedSlug}`);
    }
  }

  if (isEditing && editBaseline) {
    return (
      <BurgerEditForm
        burgerId={burgerId}
        initial={editBaseline}
        onCancel={closeEdit}
        onSaved={handleSaved}
      />
    );
  }

  return (
    <div className="mb-4 flex items-center justify-end gap-3">
      {problem ? (
        <p className="font-sans text-sm text-stone-600" role="status">
          {problem}
        </p>
      ) : null}
      <Button
        type="button"
        status="primary"
        disabled={!latest}
        onClick={() => {
          setEditBaseline(latest);
          onEditingChange(true);
        }}
      >
        Edit
      </Button>
    </div>
  );
}

export default BurgerAdminControls;
