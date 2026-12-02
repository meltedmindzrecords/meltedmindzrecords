"use client";

import { Fragment, useState } from "react";

import ArtistCard from "@/components/ArtistCard";
import MailingListForm from "@/components/MailingListForm";
import type { Artist } from "@/lib/content";

const BATCH_SIZE = 12;
const MAILING_AFTER_INDEX = 2;

/**
 * Atlantic-style square-card grid: 6 columns on desktop, 2 on mobile, exact
 * square photos, 24px horizontal / 32px vertical gaps. Shows the first batch,
 * then "+ Load More" appends the next batch in place with no page reload.
 * Optionally inserts the mailing-list block after the first few artists.
 * Cards tilt and lift on hover (see ArtistCard); no entrance animation.
 */
export default function ArtistGrid({
  artists,
  mailingTitle,
}: {
  artists: Artist[];
  /** When set, the mailing-list block is inserted after the first few artists. */
  mailingTitle?: string;
}) {
  const [visible, setVisible] = useState(BATCH_SIZE);
  const shown = artists.slice(0, visible);
  const hasMore = visible < artists.length;

  return (
    <div>
      <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
        {shown.map((artist, i) => (
          <Fragment key={artist.slug}>
            <ArtistCard artist={artist} priority={i < 6} />
            {mailingTitle && i === MAILING_AFTER_INDEX && shown.length > MAILING_AFTER_INDEX && (
              <div className="col-span-full">
                <MailingListForm title={mailingTitle} />
              </div>
            )}
          </Fragment>
        ))}
      </div>
      {hasMore && (
        <div className="mt-12 text-center">
          <button
            type="button"
            onClick={() => setVisible((v) => v + BATCH_SIZE)}
            className="text-lg font-bold text-white hover:underline"
          >
            + Load More
          </button>
        </div>
      )}
    </div>
  );
}
