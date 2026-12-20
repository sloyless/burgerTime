import BurgerReview from 'components/BurgerReview';
import type { BurgerDetailPageProps } from 'libs/burgerDetailPageProps';

export {
  getBurgerDetailStaticPaths as getStaticPaths,
  getBurgerDetailStaticProps as getStaticProps,
} from 'libs/burgerDetailPageProps';

export default function BurgerPage({
  slug,
  initialBurger,
}: Readonly<BurgerDetailPageProps>) {
  return (
    <BurgerReview
      key={initialBurger.id}
      slug={slug}
      initialBurger={initialBurger}
    />
  );
}
