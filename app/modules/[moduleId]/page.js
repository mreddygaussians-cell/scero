import { ALL_MODULE_IDS } from '@/lib/scero/modules'
import { SceroModulePage } from '@/components/scero/SceroModuleWorkspace'

export function generateStaticParams() {
  return ALL_MODULE_IDS.filter(id => id !== 'hr' && id !== 'vrm' && id !== 'integrations' && id !== 'snow' && id !== 'train').map(moduleId => ({ moduleId }))
}

export default async function DedicatedModulePage({ params }) {
  const { moduleId } = await params
  return <SceroModulePage moduleId={moduleId} />
}
