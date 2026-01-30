import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL!
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY!

console.log('🔧 Initializing Supabase:', {
  url: supabaseUrl,
  hasKey: !!supabaseAnonKey
})

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
})

export async function callEdgeFunction(functionName: string, body: any) {
  console.log('📞 Calling:', functionName, body)
  
  // ✅ Force session refresh before calling
  const { data: { session }, error: sessionError } = await supabase.auth.getSession()
  
  if (sessionError) {
    console.error('❌ Session error:', sessionError)
    throw new Error('Failed to get session')
  }
  
  if (!session) {
    console.error('❌ No active session')
    throw new Error('Not authenticated. Please log in.')
  }
  
  console.log('🔑 Using token:', session.access_token.substring(0, 20) + '...')
  console.log('👤 User:', session.user.email)
  
  // ✅ Call with explicit authorization
  const { data, error } = await supabase.functions.invoke(functionName, {
    body,
    headers: {
      Authorization: `Bearer ${session.access_token}`
    }
  })

  console.log('📥 Result:', { data, error })

  if (error) {
    console.error('❌ Error:', error)
    throw error
  }

  return data
}

export async function requestConsentRPC(params: {
  uhid: string
accessType: string
  reason: string
  expiryHours: number
}) {
  const { data, error } = await supabase.rpc('request_patient_consent', {
    p_patient_uhid: params.uhid,
    p_access_type: params.accessType,
    p_reason: params.reason,
    p_expiry_hours: params.expiryHours,
  })

  if (error) throw new Error(error.message)
  if (!data?.success) throw new Error(data?.error || 'Request failed')
  return data
}
