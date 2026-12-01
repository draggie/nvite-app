import React, { useEffect, useState } from 'react'
import { track } from './utils/track'
import './App.css'
import Header from './Header'
import { UserProvider } from './context/user.context'
import { useMagic } from './context/magic.context'
import { Steps, steps, getStepByIndex, getTotalSteps } from './steps'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const queryClient = new QueryClient()
function App() {
    // Use sequence index instead of enum order for randomized steps
    const [currentStepIndex, setCurrentStepIndex] = useState<number>(0)
    const { magic } = useMagic()

    // Log every screen shown, so a stuck visit shows up as a timeline that just stops
    useEffect(() => {
        const step = getStepByIndex(currentStepIndex)
        track(magic ? 'DESTROYED' : step ? Steps[step.order] : 'NO_STEP')
    }, [currentStepIndex, magic])

    if (magic) return <h1>APLIKACJA ZNISZCZONA</h1>

    const renderStep = () => {
        const step = getStepByIndex(currentStepIndex)
        if (step) {
            return <step.component onNext={() => {
                // Move to next step in sequence
                const nextIndex = currentStepIndex + 1
                if (nextIndex < getTotalSteps()) {
                    setCurrentStepIndex(nextIndex)
                }
            }} />
        }
    }

    return (
        <QueryClientProvider client={queryClient}>
            <UserProvider>
                <div className='App'>
                    <Header />
                    <div className='flex flex-row align-items-center justify-content-center mt-5'>
                        {renderStep()}
                    </div>
                </div>
            </UserProvider>
        </QueryClientProvider>
    )
}

export default App
