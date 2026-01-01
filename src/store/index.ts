// store/index.ts
import { configureStore } from "@reduxjs/toolkit";
import employeesReducer from "./employeesSlice";
import salariesReducer from "./salariesSlice";
import attendanceReducer from "./attendanceSlice";
import monthlySalaryReducer from "./monthlySalariesSlice";
import  settingReducer from "./settingsSlice";
import supprtReducer from "./supportSlice";
import chatReducer from "./chatSlice";
import authReducer from "./authSlice";
import leaveReducer from "./leaveSlice";
import profileReducer from './profileSlice';
import supportDataReducer from './supportDataSlice'
import notificationsReducer from './notificationsSlice'


export const store = configureStore({
  reducer: {
    employees: employeesReducer,
    salaries: salariesReducer,
      attendance: attendanceReducer,
    monthlySalary : monthlySalaryReducer ,
    setting: settingReducer,
    support: supprtReducer,
    supportData: supportDataReducer,
    chat: chatReducer,
     auth: authReducer,
     leave : leaveReducer,
     profile:profileReducer,
    notifications: notificationsReducer,
   
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
