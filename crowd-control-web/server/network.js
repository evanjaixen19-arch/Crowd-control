export function publicAddress(env=process.env){
 const value=env.PUBLIC_URL||env.RENDER_EXTERNAL_URL;
 if(!value)return null;
 const url=new URL(value);
 if(!['http:','https:'].includes(url.protocol)||url.username||url.password)throw Error('PUBLIC_URL must be an HTTP or HTTPS address without credentials.');
 return url.origin;
}
