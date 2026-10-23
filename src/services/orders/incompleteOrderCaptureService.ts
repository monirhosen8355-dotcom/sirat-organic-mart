interface IncompleteOrderLead {
  name: string
  phone: string
  product: {
    id: string
    title: string
  }
}

const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID
const functionUrl = import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true'
  ? `http://127.0.0.1:5001/${projectId}/us-central1/captureIncompleteOrder`
  : `https://us-central1-${projectId}.cloudfunctions.net/captureIncompleteOrder`

export async function captureIncompleteOrderLead(
  lead: IncompleteOrderLead,
  honeypotValue: string
): Promise<void> {
  const response = await fetch(functionUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Incomplete-Order-Trap': honeypotValue,
    },
    body: JSON.stringify(lead),
  })

  if (!response.ok && response.status !== 204) {
    throw new Error(`অসম্পূর্ণ অর্ডারের তথ্য পাঠানো যায়নি (${response.status})`)
  }
}
