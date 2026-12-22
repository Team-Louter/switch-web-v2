import { Fragment, useEffect, useRef, useState } from 'react';

import { findCommentLinks } from '../model/commentLinks';
import { extractCommunityKlipyGifLinks } from '../model/klipyGifLink';
import * as S from './CommunityCommentBranch.style';
import { CommunityKlipyGifPreview } from './CommunityKlipyGifPreview';
import { CommunityLinkPreview, CommunityLinkSource } from './CommunityLinkPreview';

const MAX_COMMENT_LINK_PREVIEWS = 2;

interface CommunityCommentBodyProps {
  content: string;
  isDeleted: boolean;
  replyToUserName?: string;
}

export function CommunityCommentBody({
  content,
  isDeleted,
  replyToUserName,
}: CommunityCommentBodyProps) {
  const commentTextRef = useRef<HTMLParagraphElement>(null);
  const [shouldLoadPreviews, setShouldLoadPreviews] = useState(false);
  const { text, klipyGifLinks } = isDeleted
    ? { text: content, klipyGifLinks: [] }
    : extractCommunityKlipyGifLinks(content);
  const links = isDeleted ? [] : findCommentLinks(text);
  const hasLinks = links.length > 0;
  const previewUrls = shouldLoadPreviews
    ? [...new Set(links.map(({ href }) => href))].slice(0, MAX_COMMENT_LINK_PREVIEWS)
    : [];

  useEffect(() => {
    const commentText = commentTextRef.current;
    if (!hasLinks || shouldLoadPreviews || !commentText || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setShouldLoadPreviews(true);
        observer.disconnect();
      }
    }, { rootMargin: '300px 0px' });

    observer.observe(commentText);
    return () => observer.disconnect();
  }, [hasLinks, shouldLoadPreviews]);

  return (
    <>
      {(text || replyToUserName) && (
        <S.CommentText ref={commentTextRef} $isDeleted={isDeleted}>
          {replyToUserName && <S.CommentMention>@{replyToUserName}</S.CommentMention>}
          {links.map(({ href, start, end }, index) => (
            <Fragment key={start}>
              {text.slice(links[index - 1]?.end ?? 0, start)}
              <CommunityLinkSource href={href}>{text.slice(start, end)}</CommunityLinkSource>
            </Fragment>
          ))}
          {text.slice(links.at(-1)?.end ?? 0)}
        </S.CommentText>
      )}
      {previewUrls.map((href) => <CommunityLinkPreview key={href} href={href} />)}
      {klipyGifLinks.map((gifLink, index) => (
        <CommunityKlipyGifPreview
          key={`${gifLink.slug}-${index}`}
          href={gifLink.href}
          slug={gifLink.slug}
        />
      ))}
    </>
  );
}
