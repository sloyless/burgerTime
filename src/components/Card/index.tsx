/* eslint-disable tailwindcss/no-unnecessary-arbitrary-value */
import { memo } from 'react';
import Link from 'next/link';
import BurgerPhoto from 'components/BurgerPhoto';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faStar } from '@fortawesome/free-solid-svg-icons';

import {
  calculateTimestamp,
  getDisplayScore,
  getFormattedDate,
} from 'functions';

import type { DocumentData } from 'firebase/firestore';
import LocationLink from 'components/LocationLink';
import ScoreBadge from 'components/ScoreBadge';
import type { Burger } from 'utils/types';
import { getBurgerPath } from 'utils/burgerPaths';
import { pickBurgerImageReference } from 'libs/burgerPhotoRefs';

type Props = {
  burger: DocumentData;
  featured?: boolean;
  imagePriority?: boolean;
  inTopTen?: boolean;
  /** Small tile on phones, full row on desktop. */
  responsive?: boolean;
  url: string;
};

type Variant = {
  burger: DocumentData;
  displayScore: number;
  imagePriority: boolean;
  inTopTen: boolean;
  url: string;
};

function TopTenStar({
  className,
  iconClassName,
}: Readonly<{ className: string; iconClassName: string }>) {
  return (
    <span className={className} title="Top 10 all-time">
      <FontAwesomeIcon icon={faStar} className={iconClassName} />
    </span>
  );
}

function ReviewDate({ burger }: Readonly<{ burger: DocumentData }>) {
  const timestampDate = calculateTimestamp(burger?.timestamp?.seconds);
  if (!timestampDate) return null;
  return (
    <time
      className="mt-1 block font-sans text-xs text-stone-500"
      dateTime={timestampDate.toISOString()}
    >
      {getFormattedDate(timestampDate)}
    </time>
  );
}

function Summary({ burger }: Readonly<{ burger: DocumentData }>) {
  return (
    <>
      <span className="font-bold text-stone-900">{burger.burgerName}</span>
      {burger?.notes && <span>: {burger.notes}</span>}
    </>
  );
}

/** Small tile on phones, full row on desktop. */
function ResponsiveCard({
  burger,
  displayScore,
  imagePriority,
  inTopTen,
  url,
}: Readonly<Variant>) {
  const listPhoto = pickBurgerImageReference(burger as Burger, 'cardFull');

  return (
    <article className="flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition-shadow hover:shadow-md lg:h-auto lg:min-h-48 lg:flex-row lg:items-stretch">
      <Link
        prefetch={false}
        className={`group relative block aspect-5/3 w-full shrink-0 overflow-hidden bg-stone-100 lg:aspect-auto lg:min-h-48 lg:w-2/5 ${
          listPhoto ? '' : 'lg:hidden'
        }`}
        href={url}
        title={`${burger.burgerName} at ${burger.venue}`}
      >
        {listPhoto ? (
          <BurgerPhoto
            src={listPhoto}
            alt={burger.burgerName ?? burger.venue ?? 'Burger'}
            layout="cardResponsive"
            priority={imagePriority}
            className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : null}
        <div className="absolute right-2 bottom-2 z-10 lg:hidden">
          <ScoreBadge compact score={displayScore} />
        </div>
      </Link>
      <div className="min-w-0 p-3 lg:flex-1 lg:p-5">
        <div className="flex min-w-0 flex-row gap-4">
          <div className="min-w-0 flex-1">
            <Link
              prefetch={false}
              className="flex items-start gap-1.5 text-brand-700 hover:text-brand-800 lg:gap-2"
              href={url}
            >
              <h3 className="font-venue line-clamp-2 min-w-0 flex-1 text-base leading-snug lg:line-clamp-none lg:text-2xl lg:leading-tight">
                {burger.venue}
              </h3>
              {inTopTen ? (
                <TopTenStar
                  className="mt-0.5 shrink-0 text-amber-500 lg:mt-1"
                  iconClassName="size-3.5 lg:size-4"
                />
              ) : null}
            </Link>
            <ReviewDate burger={burger} />
            <div className="hidden lg:block">
              <hr className="my-2 border-stone-200" />
              <LocationLink burger={burger} />
            </div>
          </div>
          <div className="hidden lg:block">
            <ScoreBadge score={displayScore} />
          </div>
        </div>
        <p className="mt-4 hidden min-w-0 text-sm text-stone-700 lg:line-clamp-2">
          <Summary burger={burger} />
        </p>
      </div>
    </article>
  );
}

function FullCard({
  burger,
  displayScore,
  featured,
  imagePriority,
  inTopTen,
  url,
}: Readonly<Variant & { featured: boolean }>) {
  const listPhoto = pickBurgerImageReference(
    burger as Burger,
    featured ? 'featured' : 'cardFull'
  );

  return (
    <article
      className={`max-w-full overflow-hidden rounded-2xl border bg-white shadow-sm transition-shadow hover:shadow-md ${
        featured
          ? 'border-orange-200 ring-2 ring-orange-100'
          : 'border-stone-200'
      }`}
    >
      <div className={featured ? '' : 'lg:flex lg:min-h-48 lg:items-stretch'}>
        {listPhoto ? (
          <Link
            prefetch={false}
            className={`group relative block aspect-5/3 w-full cursor-pointer overflow-hidden bg-stone-100 ${
              featured
                ? ''
                : 'lg:aspect-auto lg:h-full lg:min-h-48 lg:w-2/5 lg:shrink-0'
            }`}
            href={url}
            title={`${burger.burgerName} at ${burger.venue}`}
          >
            <BurgerPhoto
              src={listPhoto}
              alt={burger.burgerName}
              layout={featured ? 'featured' : 'cardFull'}
              priority={imagePriority}
              className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
          </Link>
        ) : null}
        <div className={`min-w-0 p-5 ${featured ? '' : 'lg:flex-1'}`}>
          <div className="flex min-w-0 flex-row gap-4">
            <div className="min-w-0 flex-1">
              <Link
                prefetch={false}
                className="block cursor-pointer text-brand-700 hover:text-brand-800"
                href={getBurgerPath(burger as Burger)}
              >
                <div className="flex items-start gap-2">
                  <h3
                    className={`font-venue min-w-0 flex-1 leading-tight ${
                      featured ? 'text-3xl' : 'text-2xl'
                    }`}
                  >
                    {burger.venue}
                  </h3>
                  {inTopTen ? (
                    <TopTenStar
                      className="mt-1 shrink-0 text-amber-500"
                      iconClassName={featured ? 'size-5' : 'size-4'}
                    />
                  ) : null}
                </div>
              </Link>
              <ReviewDate burger={burger} />
              <hr className="my-2 border-stone-200" />
              <LocationLink burger={burger} />
            </div>
            <ScoreBadge score={displayScore} />
          </div>
          <p
            className={`mt-4 min-w-0 text-stone-700 ${
              featured ? 'text-lg' : 'line-clamp-2 text-sm'
            }`}
          >
            <Summary burger={burger} />
          </p>
        </div>
      </div>
    </article>
  );
}

/**
 * Links use `prefetch={false}`: a list shows dozens of reviews, and preloading
 * them all would mean dozens of requests. Hovering or touching still preloads.
 */
function Card({
  burger,
  featured = false,
  imagePriority = false,
  inTopTen = false,
  responsive = false,
  url,
}: Readonly<Props>) {
  if (!burger) return;

  const variant = {
    burger,
    displayScore: getDisplayScore(burger as Burger),
    imagePriority,
    inTopTen,
    url,
  };
  return responsive ? (
    <ResponsiveCard {...variant} />
  ) : (
    <FullCard {...variant} featured={featured} />
  );
}

export default memo(Card);
