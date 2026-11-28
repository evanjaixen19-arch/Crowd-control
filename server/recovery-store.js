import {randomUUID} from 'node:crypto';
import {neon} from '@neondatabase/serverless';
export async function openRecoveryStore(url,{sql:provided}={}){
 const client=provided?null:neon(url);
 const sql=provided||((parts,...values)=>client.query(parts.reduce((text,part,i)=>text+(i?'$'+i:'')+part,''),values,{fetchOptions:{signal:AbortSignal.timeout(15000)}}));
 const owner=randomUUID();
 await sql`CREATE TABLE IF NOT EXISTS crowd_control_checkpoint (id integer PRIMARY KEY CHECK (id=1), owner text NOT NULL, payload jsonb NOT NULL DEFAULT '[]'::jsonb)`;
 // A new process atomically claims the writer role and reads the last checkpoint.
 // Older overlapping deployments can no longer overwrite this process's state.
 const rows=await sql`INSERT INTO crowd_control_checkpoint (id,owner,payload) VALUES (1,${owner},'[]'::jsonb) ON CONFLICT (id) DO UPDATE SET owner=EXCLUDED.owner RETURNING payload`;
 return {snapshots:rows[0].payload,async save(snapshots){const result=await sql`UPDATE crowd_control_checkpoint SET payload=${JSON.stringify(snapshots)}::jsonb WHERE id=1 AND owner=${owner} RETURNING id`;if(!result.length)throw Error('Recovery writer replaced.');}};
}
