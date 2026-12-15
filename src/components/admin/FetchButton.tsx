'use client'

import { useFormState } from 'react-dom'
import { runFetch, type FetchActionState } from '@/lib/actions'

const initial: FetchActionState = { message: '', done: false }

export default function FetchButton({ sourceId }: { sourceId?: number }) {
  const [state, formAction] = useFormState(runFetch.bind(null, sourceId), initial)

  return (
    <div>
      <form action={formAction}>
        <button type="submit">{sourceId ? 'Обновить сейчас' : 'Обновить все источники'}</button>
      </form>
      {state.done && <div className="fetch-result">{state.message}</div>}
    </div>
  )
}
