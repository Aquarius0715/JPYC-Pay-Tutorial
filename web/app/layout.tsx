export const metadata = { title: 'JPYC Gasless Pay' }
import '../styles/globals.css'
export default function RootLayout({ children }: { children: React.ReactNode }){
  return (
    <html lang="ja">
      <body>
        <div className="max-w-screen-sm mx-auto p-4">{children}</div>
      </body>
    </html>
  )
}
