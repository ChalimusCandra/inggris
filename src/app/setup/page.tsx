import { getBankCountsByCategory } from '@/data/bank';
import { MODULES_DATA } from '@/data/modules';
import { getListeningBreakdownByPart, getModuleBankBreakdown } from '@/lib/bank/selector';
import {
  hasConfiguredGeminiKey,
  resolveActiveGeminiModel,
} from '@/lib/generator/gemini-client';
import { SessionSetupClient } from '@/components/setup/SessionSetupClient';

export const dynamic = 'force-dynamic';

interface SetupPageProps {
  searchParams: Promise<{ category?: string; modules?: string }>;
}

export default async function SetupPage({ searchParams }: SetupPageProps) {
  const params = await searchParams;
  const breakdowns = {
    structure: getModuleBankBreakdown('structure'),
    reading: getModuleBankBreakdown('reading'),
    listening: getModuleBankBreakdown('listening'),
  };
  const listeningPartCounts = getListeningBreakdownByPart();
  const categoryCounts = getBankCountsByCategory();
  const hasGeminiKey = hasConfiguredGeminiKey();
  const geminiModel = resolveActiveGeminiModel(process.env.GEMINI_MODEL).model;

  return (
    <SessionSetupClient
      modules={MODULES_DATA}
      breakdowns={breakdowns}
      listeningPartCounts={listeningPartCounts}
      categoryCounts={categoryCounts}
      hasGeminiKey={hasGeminiKey}
      geminiModel={geminiModel}
      initialCategory={params.category}
      initialModules={params.modules}
    />
  );
}
