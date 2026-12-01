import { Card } from 'primereact/card'
import { Button } from 'primereact/button'
import ListPicker, { IUser } from '../ListPicker'
import React, { FC, useEffect, useRef, useState } from 'react'
import { IStep } from '../interfaces/util'
import { Toast } from 'primereact/toast'
import { useUser } from '../context/user.context'
import { ProgressSpinner } from 'primereact/progressspinner'
import { useSelectRandom } from '../mutations/user.mutation'
import { track } from '../utils/track'
import axios from 'axios'

const DREW_AS = 'drewAs'

export const UserListStep: FC<IStep> = ({ onNext }) => {
    const toast = useRef<Toast | null>(null)
    const { currentUser, setCurrentUser, setTargetUser } = useUser()
    const [isLoading, setIsLoading] = useState(false)
    const { mutate, isError, isSuccess, data } = useSelectRandom(currentUser?.id as number)

    useEffect(() => {
        if (isError) track('DRAW_REFUSED', currentUser?.name)
        if (isError)
            toast.current?.show({
                severity: 'error',
                summary: 'Oj nie ładnie',
                detail: 'Oszukiwać tak!!!',
            })
        setIsLoading(false)
    }, [isError])

    // A device that already drew (and then got stuck or reloaded) picks its draw back up.
    // Only the drawer is remembered here; the result always comes from the server, which
    // answers 412 with the saved result, or 200 with a fresh draw if the draw was reset.
    useEffect(() => {
        let saved: IUser | null = null
        try {
            saved = JSON.parse(localStorage.getItem(DREW_AS) ?? 'null')
        } catch {
            // storage blocked or garbage: just show the list
        }
        if (!saved?.id) return
        setIsLoading(true)
        setCurrentUser(saved)
        axios
            .post('/lottery/' + saved.id, null, { validateStatus: s => s === 200 || s === 412 })
            .then(r => {
                track('RESUMED', saved?.name)
                setTargetUser(r.status === 200 ? r.data : r.data.result)
                onNext()
            })
            .catch(() => setIsLoading(false))
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    useEffect(() => {
        if (isSuccess) {
            track('DRAW_OK', currentUser?.name) // who drew, never who they got
            try {
                localStorage.setItem(DREW_AS, JSON.stringify(currentUser))
            } catch {
                // storage blocked: no resume on this device, the draw itself is fine
            }
            setTargetUser(data?.data)
            setTimeout(() => {
                setIsLoading(false)
                onNext()
            }, 5000)
        }
    }, [isSuccess, data, setTargetUser, onNext])

    return (
        <>
            {isLoading ? (
                <Card title='Przetwarzam'>
                    <div className='flex flex-column justify-content-center align-items-center'>
                        Trwa nagrzewanie kryształowej kuli ...
                        <ProgressSpinner />
                    </div>
                </Card>
            ) : (
                <Card
                    title='Wybierz siebie z listy'
                    footer={
                        <Button
                            disabled={!currentUser}
                            type='button'
                            onClick={() => {
                                mutate()
                                setIsLoading(true)
                            }}
                            className='mt-2'
                        >
                            Zatwierdź
                        </Button>
                    }
                    style={{ width: '25rem', marginBottom: '2em' }}
                >
                    <div className='flex flex-row justify-content-center'>
                        <ListPicker
                            selectedUser={currentUser as IUser}
                            onConfirm={setCurrentUser}
                        />
                    </div>
                </Card>
            )}

            <Toast ref={toast} />
        </>
    )
}
