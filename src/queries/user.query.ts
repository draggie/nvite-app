import { useQuery } from '@tanstack/react-query'
import axios from 'axios'

export const useUserList = () =>
    useQuery({
        queryKey: ['userList'],
        queryFn: async () => {
            const response = await axios.get('/list')
            return response.data
        },
    })
