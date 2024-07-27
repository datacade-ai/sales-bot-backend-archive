import axios, { AxiosRequestConfig } from 'axios';

export const axiosPostRequest = async (url: string, data: any, config?: AxiosRequestConfig) => {
    try {
        const response = await axios.post(url, data, {
            headers: {
                'Content-Type': 'application/json',
                ...(config?.headers || {}),
            },
            ...config,
        });
        return response.data;
    } catch (error) {
        console.error('Error making axios request:', error.response ? error.response.data : error.message);
        throw new Error(error.response ? error.response.data : error.message);
    }
};
