export default async function(ctx) {
  const url = (ctx.env.UPDATE_URL || '').trim();
  const token = (ctx.env.DEVICE_TOKEN || '').trim();
  if (!/^https:\/\//.test(url) || !token) {
    ctx.notify({title:'DDNS 配置错误',body:'请配置 UPDATE_URL 和 DEVICE_TOKEN',sound:false});
    return;
  }
  try {
    const resp = await ctx.http.post(url, {
      policy:'DIRECT',
      timeout:10000,
      redirect:'error',
      credentials:'omit',
      headers:{Authorization:`Bearer ${token}`, 'Content-Type':'application/json'},
      body:'{}'
    });
    const data = await resp.json();
    if (resp.status !== 200 || data.success !== true || !['updated','unchanged'].includes(data.status)) {
      throw new Error(`HTTP ${resp.status}: ${data.error || 'unexpected response'}`);
    }
    const old = ctx.storage.get('egern-cf-ddns-last-ip');
    ctx.storage.set('egern-cf-ddns-last-ip',data.ip);
    if (data.status === 'updated') {
      ctx.notify({title:'Cloudflare DDNS 已更新',body:`${data.previous_ip} → ${data.ip}`,sound:false});
    } else if (old !== data.ip) {
      ctx.notify({title:'Cloudflare DDNS 已核验',body:`IP 一致：${data.ip}`,sound:false});
    }
    console.log(`[DDNS] ${data.status}: ${data.ip}`);
  } catch (e) {
    ctx.notify({title:'DDNS 同步失败',body:String(e.message || e),sound:false});
    console.log(`[DDNS] error: ${String(e.message || e)}`);
  }
}
