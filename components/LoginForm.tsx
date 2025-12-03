"use client"
import React, { useState } from 'react';
import InputField from './InputField';
import Button from './Button';
import Image from 'next/image';
import logo from '@/Assets/icons/Logo2.png';
import User from '@/Assets/icons/user.svg';
import Lock from '@/Assets/icons/password.svg';
import { FaEye, FaEyeSlash } from 'react-icons/fa';

interface LoginFormProps {
  onSubmit: (mobileNo: string, password: string, e: React.FormEvent) => void;
  Loading: boolean;
}

const LoginForm: React.FC<LoginFormProps> = ({ onSubmit, Loading }) => {
  const [userid, setUserid] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(userid, password, e);
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col items-center w-full rounded-[10px] p-4 sm:p-6 md:p-6 bg-[radial-gradient(circle,_#ffedd5,_#9DC53E)]">
      <Image src={logo} alt="noclass" height={110} width={110} />
      <h1 className="text-2xl  font-bold mt-2 sm:text-md text-center mb-6">
        Sign In
      </h1>
      <p className="text-sm text-center font-extralight text-gray-500 mb-4">
        Welcome back! Please enter your details.
      </p>
      <div className="w-full max-w-sm items-center flex flex-col space-y-4">
        <InputField
          type="text"
          value={userid}
          onChange={(e) => setUserid(e.target.value)}
          placeholder="user id"
          aria-label="user id"
          icon={<Image src={User} alt="user icon" width={18} height={18} />}
        />
        <div className="relative w-full">
          <InputField
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)}
            placeholder="password"
            aria-label="password"
            icon={<Image src={Lock} alt="user icon" width={18} height={18} />}
          />
          <button
            type="button"
            onClick={togglePasswordVisibility}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-orange-500 focus:outline-none"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <FaEyeSlash size={16} /> : <FaEye size={16} />}
          </button>
        </div>
        {/* <button className="flex flex-col justify-end items-end w-full text-base text-center font-extralight text-gray-500 hover:text-orange-500 transition-colors">
          Forgot Password?
        </button> */}
        <Button loading={Loading} type="submit">
          {Loading ? (<></>) : 'Get Started'}
        </Button>
      </div>
    </form>
  );
};

export default LoginForm;