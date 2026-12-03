import { useMutation } from '@tanstack/react-query'
import axios from 'axios'
import { IUser } from '../ListPicker'

export const useSelectRandom = (id: number) => {
    return useMutation({
        mutationFn: async () => {
            return await axios.post<IUser & { reminder?: boolean }>('/lottery/' + id)
        },
    })
}
