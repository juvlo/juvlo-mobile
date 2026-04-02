
const loginWithApple = (req, res) => {
    res.json({ message: "login with Apple" })
}

const loginWithGoogle = (req, res) => {
    res.json({ message: "login with Google" })
}


const registerWithGoogle = (req, res) => {
    res.json({ message: "register with Google" })
}


const registerWithApple = (req, res) => {
    res.json({ message: "register with Apple" })
}

const loginWithDefaultAuth = (req, res) => {
    res.json({ message: "login with username" })
}

const registerWithDefaultAuth = (req, res) => {
    res.json({ message: "register with username " })
    
}

export {
    loginWithApple,
    loginWithGoogle,
    registerWithGoogle,
    registerWithApple,
    loginWithDefaultAuth,
    registerWithDefaultAuth
}