import { BookingPage } from './booking'
import { currentPage, type Booking, type BrowserTab, type PageKey } from './local'

type PageProps = {
  tab:BrowserTab
  visit:(key:PageKey)=>void
  book:(value:Booking)=>void
}

export function DemoPage({tab,visit,book}:PageProps) {
  switch (currentPage(tab)) {
    case 'rooms': return <BookingPage value={tab.booking} change={book}/>
    case 'start': return <div className="web-start">
      <h2>本地演示网页</h2>
      <button onClick={()=>visit('example')}>Example Domain<small>example.com</small></button>
      <button onClick={()=>visit('rooms')}>栖木办公 · 查找会议室<small>rooms.qimu.example</small></button>
    </div>
    case 'details': return <div className="web-info">
      <h1>Example Domains</h1>
      <p>example.com、example.net 和 example.org 是为文档和示例保留的域名。</p>
      <p>这里是本地演示。你可以返回示例页，也可以打开会议室查询页试试搜索和选择。</p>
      <button onClick={()=>visit('example')}>返回示例页</button>
      <button onClick={()=>visit('rooms')}>打开会议室查询</button>
    </div>
    case 'example': return <div className="web-example">
      <article>
        <svg viewBox="0 0 36 36" width="36" height="36" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true">
          <path d="M18 33Q12 29 2 29V5h5m11 28q6-4 16-4V5Q23 5 18 9Zm0-24Q14 5 7 2v23q7 1 11 8"/>
          <path d="M23 11h1v2l-1 2m4-4h1v2l-1 2"/>
        </svg>
        <p data-agent-target="intro">该域名仅用于文档示例，无需获得许可。这并非一项服务，请勿将其用于测试和监控目的。</p>
        <p lang="en">This domain is for use in documentation examples without needing permission. This is not a service: avoid relying on it for testing and monitoring purposes.</p>
        <p dir="rtl" lang="ar">هذا النطاق مخصص للاستخدام في أمثلة التوثيق دون الحاجة إلى إذن. هذه ليست خدمة. يرجى عدم استخدامه لأغراض الاختبار والمراقبة.</p>
        <p lang="fr">L’usage de ce domaine est réservé aux exemples de documentation, sans autorisation préalable. Il ne s’agit pas d’un service, son utilisation pour des tests ou de la surveillance est à éviter.</p>
        <p lang="ru">Данный домен предназначен для использования в примерах документации без получения предварительного разрешения. Это не сервис. Просьба не использовать его для тестирования и мониторинга.</p>
        <p lang="es">Este dominio está destinado al uso en ejemplos de documentación sin necesidad de permiso. No es un servicio, evite utilizarlo para pruebas y monitoreo.</p>
        <button data-agent-target="learn" onClick={()=>visit('details')}>Learn more</button>
      </article>
    </div>
  }
}
