import React, { FC } from 'react'
import { Card } from 'primereact/card'
import { useUser } from '../context/user.context'
import { IStep } from '../interfaces/util'

export const FinalStep: FC<IStep> = () => {
    const { targetUser } = useUser()

    return (
        <Card title='No dobra, po co ta agresja'>
            Twój wynik to: <b>{targetUser?.name}</b>
            <br />
            Zapomnisz? Wejdź tu jeszcze raz i wybierz siebie z listy, kula wszystko pamięta.
        </Card>
    )
}
