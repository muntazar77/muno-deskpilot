import React from "react";
import { KnowledgeBaseClient } from "@/components/knowledge/knowledge-base-client";
import { canManageKnowledgeBase, requireWorkspaceContext } from "@/lib/auth";
import { listKnowledgeArticles } from "@/lib/repository";

export default async function KnowledgeBasePage() {
  const ctx = await requireWorkspaceContext();
  const articles = await listKnowledgeArticles(ctx);

  return (
    <KnowledgeBaseClient
      initialArticles={articles}
      canManage={canManageKnowledgeBase(ctx.role)}
    />
  );
}
