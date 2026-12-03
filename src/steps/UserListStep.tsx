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

export const UserListStep: FC<IStep> = ({ onNext }) => {
    const toast = useRef<Toast | null>(null)
    const { currentUser, setCurrentUser, setTargetUser } = useUser()
    const [isLoading, setIsLoading] = useState(false)
    const [reminded, setReminded] = useState(false)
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

    useEffect(() => {
        if (!isSuccess) return
        setTargetUser(data?.data)
        // Already drew earlier: the server sends the saved result back, so show it straight away
        if (data?.data.reminder) {
            track('REMINDER', currentUser?.name)
            setIsLoading(false)
            setReminded(true)
            return
        }
        track('DRAW_OK', currentUser?.name) // who drew, never who they got
        setTimeout(() => {
            setIsLoading(false)
            onNext()
        }, 5000)
    }, [isSuccess, data, setTargetUser, onNext])

    if (reminded)
        return (
            <Card title='Kula ma dobrą pamięć'>
                {currentUser?.name}, losowanie masz już za sobą. Twój wynik to: <b>{data?.data.name}</b>
            </Card>
        )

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
