import { isBurgerInTopTenLookup } from 'libs/topTenMatch';
import type { Burger } from 'utils/types';
import { getBurgerPath } from 'utils/burgerPaths';
import Card from 'components/Card';

type Props = {
  listItems: Burger[];
  topTenPaths: ReadonlySet<string>;
};

function HomeReviewList({ listItems, topTenPaths }: Readonly<Props>) {
  if (!listItems.length) return null;

  return (
    <div className="grid grid-cols-2 gap-3 lg:flex lg:flex-col lg:gap-8">
      {listItems.map((item) => (
        <Card
          key={item.id}
          responsive
          burger={item}
          inTopTen={isBurgerInTopTenLookup(item, topTenPaths)}
          url={getBurgerPath(item)}
        />
      ))}
    </div>
  );
}

export default HomeReviewList;
