import React from "react";
import { KnowledgeBaseClient } from "@/components/knowledge/knowledge-base-client";
import { canManageKnowledgeBase, requireAuth } from "@/lib/auth";
import { listKnowledgeArticles } from "@/lib/repository";

export default async function KnowledgeBasePage() {
  const user = await requireAuth();
  const articles = await listKnowledgeArticles(user);

  return (
    <KnowledgeBaseClient
      initialArticles={articles}
      canManage={canManageKnowledgeBase(user)}
    />
  );
}
