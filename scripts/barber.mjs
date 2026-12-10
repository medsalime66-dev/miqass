import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
const env = Object.fromEntries(fs.readFileSync('.env.local','utf8').trim().split('\n').map(l=>{const i=l.indexOf('=');return [l.slice(0,i),l.slice(i+1)]}));
const s=createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY,{auth:{persistSession:false}});
await s.auth.signInWithPassword({email:'barber@miqass.demo',password:'Miqass2026!'});
const action=process.argv[2];
const st={accept:'pending',start:'accepted',finish:'in_chair'}[action];
const { data } = await s.from('requests').select('id,customer_name').eq('status',st).eq('customer_name','Med').limit(1).single();
const r = await s.rpc(action+'_request',{p_id:data.id}); console.log(action, data.customer_name, r.error?.message||'ok');
