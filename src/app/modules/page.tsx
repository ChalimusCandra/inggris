import { MODULES_DATA } from '@/data/modules';
import { ModulesClient } from '@/components/modules/ModulesClient';

export default function ModulesPage() {
  return <ModulesClient modules={MODULES_DATA} />;
}
