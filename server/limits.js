// Bounded token buckets. Identity comes from the transport, never client headers.
export function createLimiter({capacity=80,perSecond=25,maxKeys=10000,now=Date.now}={}){
 const buckets=new Map();
 return {allow(key,cost=1){const time=now();let b=buckets.get(key);if(!b){if(buckets.size>=maxKeys){for(const [id,entry]of buckets)if(time-entry.at>60000)buckets.delete(id);if(buckets.size>=maxKeys)return false;}b={tokens:capacity,at:time};buckets.set(key,b);}b.tokens=Math.min(capacity,b.tokens+(time-b.at)*perSecond/1000);b.at=time;if(b.tokens<cost)return false;b.tokens-=cost;return true;},remove:key=>buckets.delete(key)};
}
