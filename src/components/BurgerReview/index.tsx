import { useState } from 'react';
import dynamic from 'next/dynamic';

import BurgerDetailView from 'components/BurgerDetailView';
import BurgerPageMeta from 'components/BurgerPageMeta';
import BurgerRules from 'components/BurgerRules';
import { useAuth } from 'context/AuthContext';
import { ADMINUID, getDisplayScore } from 'functions';
import { Layout } from 'layout';
import type { BurgerDetailPageProps } from 'libs/burgerDetailPageProps';
import { BURGER_WITH_RULES_MAIN_CLASSNAME } from 'theme/layout';
import { serverBurgerToBurger } from 'utils/serverBurger';
import type { Burger } from 'utils/types';

/** Firestore and the edit form only download for the admin. */
const BurgerAdminControls = dynamic(
  () => import('components/BurgerAdminControls'),
  { ssr: false }
);

function BurgerReview({
  slug,
  initialBurger,
}: Readonly<BurgerDetailPageProps>) {
  const { user } = useAuth();
  const [liveBurger, setLiveBurger] = useState<Burger | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  const isAdmin = user?.uid === ADMINUID;
  const burger = liveBurger ?? serverBurgerToBurger(initialBurger);

  return (
    <Layout padding={false}>
      <BurgerPageMeta burger={burger} urlSegment={slug} />
      <main className={BURGER_WITH_RULES_MAIN_CLASSNAME}>
        <div className="max-w-full min-w-0 flex-1">
          {isAdmin ? (
            <BurgerAdminControls
              burgerId={initialBurger.id}
              isEditing={isEditing}
              onEditingChange={setIsEditing}
              onLiveBurger={setLiveBurger}
              slug={slug}
            />
          ) : null}
          {isAdmin && isEditing ? null : (
            <BurgerDetailView burger={burger} score={getDisplayScore(burger)} />
          )}
        </div>
        <BurgerRules />
      </main>
    </Layout>
  );
}

export default BurgerReview;
