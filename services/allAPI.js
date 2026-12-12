import commonAPI from "./commonAPI"
import serverURL from "./serverURL"


export const registerUserAPI = async (reqBody) => {
    return await commonAPI("POST", `${serverURL}/auth/register`, reqBody)
}
export const loginUserAPI = async (reqBody) => {
    return await commonAPI("POST", `${serverURL}/auth/login`, reqBody)
}
export const getUserAPI = async (reqHeader) => {
    return await commonAPI("GET", `${serverURL}/auth/me`, {}, reqHeader)
}
// The 4-digit app PIN, saved (hashed) in the database
export const setPinAPI = async (reqBody, reqHeader) => {
    return await commonAPI("PUT", `${serverURL}/auth/pin`, reqBody, reqHeader)
}
export const verifyPinAPI = async (reqBody, reqHeader) => {
    return await commonAPI("POST", `${serverURL}/auth/pin/verify`, reqBody, reqHeader)
}
export const getExpensesAPI = async (reqHeader) => {
    return await commonAPI("GET", `${serverURL}/expenses`, {}, reqHeader)
}
export const addExpenseAPI = async (reqBody, reqHeader) => {
    return await commonAPI("POST", `${serverURL}/expenses`, reqBody, reqHeader)
}
export const updateExpenseAPI = async (id, reqBody, reqHeader) => {
    return await commonAPI("PUT", `${serverURL}/expenses/${id}`, reqBody, reqHeader)
}
export const deleteExpenseAPI = async (id, reqHeader) => {
    return await commonAPI("DELETE", `${serverURL}/expenses/${id}`, {}, reqHeader)
}
export const getSplitsAPI = async (reqHeader) => {
    return await commonAPI("GET", `${serverURL}/splits`, {}, reqHeader)
}
export const addSplitAPI = async (reqBody, reqHeader) => {
    return await commonAPI("POST", `${serverURL}/splits`, reqBody, reqHeader)
}
export const deleteSplitAPI = async (id, reqHeader) => {
    return await commonAPI("DELETE", `${serverURL}/splits/${id}`, {}, reqHeader)
}
export const addSplitSpendAPI = async (id, reqBody, reqHeader) => {
    return await commonAPI("POST", `${serverURL}/splits/${id}/spends`, reqBody, reqHeader)
}
export const deleteSplitSpendAPI = async (id, spendId, reqHeader) => {
    return await commonAPI("DELETE", `${serverURL}/splits/${id}/spends/${spendId}`, {}, reqHeader)
}
