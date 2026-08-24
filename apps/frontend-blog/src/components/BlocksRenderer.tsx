import React from 'react';
import { BlocksRenderer as StrapiBlocksRenderer, type BlocksContent } from '@strapi/blocks-react-renderer';

interface Props {
  content: BlocksContent;
}

export default function BlocksRenderer({ content }: Props) {
  if (!content) return null;

  return (
    <div className="prose dark:prose-invert max-w-none prose-pre:bg-slate-900 dark:prose-pre:bg-slate-800">
      <StrapiBlocksRenderer content={content} />
    </div>
  );
}