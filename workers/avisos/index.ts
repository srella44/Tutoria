// Worker «tutoria-avisos»: cada minuto mira si ha llegado el momento de algún aviso y lo envía a los
// aparatos suscritos (decisión 0028). Pages no admite cron, por eso es un Worker aparte con la misma base D1.
import { enviarDebidos, pushConfigurado, type EnvPush } from '../../servidor/webpush'

export default {
  async scheduled(_evento, env, ctx) {
    if (!pushConfigurado(env)) return
    ctx.waitUntil(enviarDebidos(env).then((n) => { if (n) console.log(`avisos enviados: ${n}`) }))
  },
} satisfies ExportedHandler<EnvPush>
