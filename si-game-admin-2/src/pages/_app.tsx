import '../styles/globals.css'
import '../styles/party.css'
import '../styles/fun.css'
import React, { memo } from 'react'
import { ConfigProvider } from 'antd'
import type { AppProps } from 'next/app'
import Head from 'next/head'

import theme from '../theme/themeConfig'
import { KeyPressProvider } from '@/hooks/useKeyPress'
import { SoundProvider } from '@/hooks/useSound'
import { MessageHolder } from '@/utils/notify'

const App = memo(function App({ Component, pageProps }: AppProps) {
  return (
    <ConfigProvider theme={theme}>
      <Head>
        <title>oneButton</title>
      </Head>
      <MessageHolder />
      <SoundProvider>
        <KeyPressProvider>
          <Component {...pageProps} />
        </KeyPressProvider>
      </SoundProvider>
    </ConfigProvider>
  )
})

export default App
