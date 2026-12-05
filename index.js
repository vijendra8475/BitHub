// Connect to TiDB Cloud
// const connection = mysql.createConnection({
//     host: process.env.DB_HOST,
//     port: Number(process.env.DB_PORT || 4000),
//     user: process.env.DB_USER,
//     password: process.env.DB_PASSWORD,
//     database: process.env.DB_NAME || 'rest',

//     // TiDB Cloud Serverless requires TLS
//     ssl: {
//         minVersion: 'TLSv1.2'
//     }
// });

// connection.connect((err) => {
//     if (err) {
//         console.error('❌ TiDB connection failed:', err.message);
//         return;
//     }

//     console.log('✅ Connected to TiDB Cloud successfully!');
// });




require("dotenv").config();

const express = require("express");
const path = require("path");
const session = require("express-session");
const bcrypt = require("bcrypt");
const mysql = require("mysql2");
const { v4: uuidv4 } = require("uuid");

const app = express();

app.disable("x-powered-by");

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.static(path.join(__dirname, "public")));
app.use(express.urlencoded({ extended: false, limit: "20kb" }));

if (!process.env.SESSION_SECRET) {
    throw new Error("SESSION_SECRET is missing from .env");
}

app.use(session({
    name: "bitehub.sid",
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 1000 * 60 * 60 * 8
    }
}));

app.use((req, res, next) => {
    res.locals.currentPath = req.path;
    res.locals.currentUser = req.session?.user || null;
    next();
});

app.use((req, res, next) => {
    res.locals.currentUser = req.session.user || null;
    next();
});

const connection = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 4000),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: {
        minVersion: "TLSv1.2"
    },
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

connection.query("SELECT 1", (err) => {
    if (err) {
        console.error("Database connection failed:", err.message);
        process.exit(1);
    }

    console.log("Connected to database successfully.");
});

app.listen(process.env.PORT || 5000, () => {
    console.log(`Server listening on port ${process.env.PORT || 5000}`);
});


app.get('/',(req, res) => {
    // if(global_userId){
    //     res.redirect(`/home/${global_userId}`)
    // }
    // else{
    //     res.redirect('/user-register');
    // }

    res.redirect('/home/112')
})


app.get("/home/:id", (req, res) => {
    const requestedId = req.params.id;
    const loggedInUser = req.session.user;

    if (loggedInUser?.role === "user") {
        return res.render("Home", {
            id: loggedInUser.id,
            user: loggedInUser.id
        });
    }

    // Preserve guest browsing through your existing guest ID.
    return res.render("Home", {
        id: "112",
        user: ""
    });
});



app.get('/veg/:id',(req, res) => {
    let { id } = req.params
    let q = 'select * from vegfood'
    try{
        connection.query(q,(err,result) => {
            if(err) throw err;
            // console.log(result);
            res.render('veg.ejs',{food : result, id,currentPage: 'veg'})
        })
       }
       catch(err){
        console.log(err);
    }
})

app.get('/nonveg/:id',(req, res) => {
    let { id } = req.params
    let q = 'select * from nonvegfood'
    try{
        connection.query(q,(err,result) => {
            if(err) throw err;
            // console.log(result);
            res.render("nonveg", {
                food: result,
                id: req.params.id,
                currentPage: 'nonveg'
            });
        })
       }
       catch(err){
        console.log(err);
    }
})

app.get('/icecream/:id',(req, res) => {
    let { id } = req.params
    let q = 'select * from icecream'
    try{
        connection.query(q,(err,result) => {
            if(err) throw err;
            // console.log(result);
            res.render('icecream.ejs',{food : result, id,currentPage: 'ice-cream'})
        })
       }
       catch(err){
        console.log(err);
    }
})
app.get('/milkshakes/:id',(req, res) => {
    let { id } = req.params
    let q = 'select * from milkshakes'
    try{
        connection.query(q,(err,result) => {
            if(err) throw err;
            // console.log(result);
            res.render('milkshakes.ejs',{food : result, id,currentPage: 'milkshakes'})
        })
       }
       catch(err){
        console.log(err);
    }
})
app.get('/juices/:id',(req, res) => {
    let { id } = req.params
    let q = 'select * from juices'
    try{
        connection.query(q,(err,result) => {
            if(err) throw err;
            // console.log(result);
            res.render('juices.ejs',{food : result, id,currentPage: 'juices'})
        })
       }
       catch(err){
        console.log(err);
    }
})
app.get('/cakes/:id',(req, res) => {
    let { id } = req.params
    let q = 'select * from cakes'
    try{
        connection.query(q,(err,result) => {
            if(err) throw err;
            // console.log(result);
            res.render('cakes.ejs',{food : result, id,currentPage: 'cakes'})
        })
       }
       catch(err){
        console.log(err);
    }
})




app.get("/search/:id", (req, res) => {
    const { id } = req.params;
    const query = (req.query.q || "").trim();

    if (!query) {
        return res.redirect(`/home/${encodeURIComponent(id)}`);
    }

    const searchTerm = `%${query}%`;

    const sql = `
        SELECT name, price, img, NULL AS des, 'veg' AS category
        FROM vegfood
        WHERE LOWER(name) LIKE LOWER(?)

        UNION ALL

        SELECT name, price, img, des, 'non-veg' AS category
        FROM nonvegfood
        WHERE LOWER(name) LIKE LOWER(?)

        UNION ALL

        SELECT name, price, img, des, 'milkshake' AS category
        FROM milkshakes
        WHERE LOWER(name) LIKE LOWER(?)

        UNION ALL

        SELECT name, price, img, des, 'juice' AS category
        FROM juices
        WHERE LOWER(name) LIKE LOWER(?)

        UNION ALL

        SELECT name, price, img, des, 'cake' AS category
        FROM cakes
        WHERE LOWER(name) LIKE LOWER(?)

        UNION ALL

        SELECT flavor AS name, price, NULL AS img, des,
               'icecream' AS category
        FROM icecream
        WHERE LOWER(flavor) LIKE LOWER(?)

        ORDER BY name ASC
    `;

    const params = Array(6).fill(searchTerm);

    connection.query(sql, params, (err, results) => {
        if (err) {
            console.error("Search error:", err);
            return res.status(500).send("Unable to search the menu.");
        }

        res.render("search", {
            id,
            query,
            food: results
        });
    });
});






app.get('/addtocart/:id/:food/:price/:category',(req, res) => {
    const { id } = req.params;
    let { food, price, category} = req.params;

    let w = `select * from cart where item="${food}" AND id="${id}"`;

    connection.query(w, (err, ress) => {
        console.log(ress);
        
        if(ress.length > 0){
            res.redirect(req.get('referer'));
        }
        else{
                let q = `insert into cart(id,item,quant,category,price) value (?)`;
                connection.query(q, [[id, food, 1, category, price]], (err, ress) => {
                    if(err) {
                        console.log(err);
                        return;
                    }
                    res.redirect(req.get('referer'));
                })
                
        }
    })
})


app.get("/cart/:id", (req, res) => {
    const { id } = req.params;

    const sql = `
        SELECT
            c.item,
            c.price,
            c.quant,
            c.category,
            c.id,
            COALESCE(
                v.img, n.img, m.img, j.img, k.img
            ) AS img,
            COALESCE(
                n.des, m.des, j.des, k.des, ice.des
            ) AS des
        FROM cart c

        LEFT JOIN vegfood v
            ON LOWER(REPLACE(c.category, '-', '')) = 'veg'
            AND v.name = c.item

        LEFT JOIN nonvegfood n
            ON LOWER(REPLACE(c.category, '-', '')) = 'nonveg'
            AND n.name = c.item

        LEFT JOIN milkshakes m
            ON LOWER(REPLACE(c.category, '-', '')) = 'milkshake'
            AND m.name = c.item

        LEFT JOIN juices j
            ON LOWER(REPLACE(c.category, '-', '')) = 'juice'
            AND j.name = c.item

        LEFT JOIN cakes k
            ON LOWER(REPLACE(c.category, '-', '')) = 'cake'
            AND k.name = c.item

        LEFT JOIN icecream ice
            ON LOWER(REPLACE(c.category, '-', '')) = 'icecream'
            AND ice.flavor = c.item

        WHERE c.id = ?
    `;

    connection.query(sql, [id], (err, food) => {
        if (err) {
            console.error("Cart error:", err);
            return res.status(500).send("Unable to load cart.");
        }

        res.render("cart", { id, food , currentPage: 'cart'});
    });
});


app.get('/removefromcart/:id/:item', (req, res) => {
    let { item, id } = req.params;
    

    let q = `DELETE FROM cart WHERE id="${id}" AND item="${item}"`
    try{
        connection.query(q,(err,result) => {
            if(err) throw err;
            console.log(result);
            res.redirect(`/cart/${id}`);
        })
       }
       catch(err){
        console.log(err);
    }
})


app.post('/place-order/:id', (req, res) => {
    const { id } = req.params;
    const { ins } = req.body;

    // Verify logged-in customer
    if (
        !req.session.user ||
        req.session.user.role !== 'user' ||
        req.session.user.id !== id
    ) {
        return res.redirect('/user-login');
    }

    // Fetch user details
    connection.query(
        'SELECT id, name, mobile, email, address FROM users WHERE id = ? LIMIT 1',
        [id],
        (userErr, userResults) => {
            if (userErr) {
                console.error('User fetch error:', userErr.message);
                return res.status(500).send('Unable to process order.');
            }

            if (!userResults.length) {
                return res.status(404).send('User not found.');
            }

            const user = userResults[0];

            // Fetch cart items
            connection.query(
                'SELECT item, price, quant FROM cart WHERE id = ?',
                [id],
                (cartErr, cartItems) => {
                    if (cartErr) {
                        console.error('Cart fetch error:', cartErr.message);
                        return res.status(500).send('Unable to process order.');
                    }

                    if (!cartItems.length) {
                        return res.redirect(`/cart/${id}`);
                    }

                    // Prepare order information
                    const items = cartItems.map(item =>
                        `${item.item} (${item.quant})`
                    );

                    const orderItems = items.join(', ');

                    // Calculate total = price × quantity
                    const totalPrice = cartItems.reduce(
                        (total, item) =>
                            total + (Number(item.price) * Number(item.quant)),
                        0
                    );

                    const orderId = uuidv4();

                    // Insert order into database
                    const insertQuery = `
                        INSERT INTO orders
                        (items, price, customer, mobile, email, address, instruction, id, userId)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    `;

                    const values = [
                        orderItems,
                        totalPrice,
                        user.name,
                        user.mobile,
                        user.email,
                        user.address,
                        ins || '',
                        orderId,
                        id
                    ];

                    connection.query(
                        insertQuery,
                        values,
                        (insertErr) => {
                            if (insertErr) {
                                console.error('Order insertion error:', insertErr.message);
                                return res.status(500).send('Unable to place your order.');
                            }

                            // Clear cart after successful order insertion
                            connection.query(
                                'DELETE FROM cart WHERE id = ?',
                                [id],
                                (deleteErr) => {
                                    if (deleteErr) {
                                        console.error(
                                            'Cart clearing error:',
                                            deleteErr.message
                                        );
                                    }

                                    // Render order confirmation page
                                    return res.render('orderplaced', {
                                        id,
                                        order: {
                                            id: orderId,
                                            items: orderItems,
                                            price: totalPrice,
                                            instruction: ins || '',
                                            response: 'pending'
                                        }
                                    });
                                }
                            );
                        }
                    );
                }
            );
        }
    );
});


app.get('/addinfo', (req, res) => {
    res.render('addinfo');
})

// app.post('/submit-info', (req, res) => {
//     let { name, email, instruction, mobile_no, address } = req.body;
//     // console.log(name, email,instruction,mobile_no,address);
// })

app.get('/login',(req,res) => {
    res.render('login');
})



app.post("/login", (req, res) => {
    const mobile = String(req.body.mobile || "").trim();
    const password = String(req.body.password || "");

    if (!mobile || !password || mobile.length > 20 || password.length > 128) {
        return res.status(400).send("Invalid credentials.");
    }

    connection.query(
        "SELECT name, mobile, password FROM admins WHERE mobile = ? LIMIT 1",
        [mobile],
        async (err, results) => {
            if (err) {
                console.error("Admin login failed:", err.message);
                return res.status(500).send("Unable to log in.");
            }

            if (!results.length) {
                return res.status(401).send("Invalid credentials.");
            }

            const admin = results[0];
            let valid = false;

            try {
                if (/^\$2[aby]\$/.test(admin.password)) {
                    valid = await bcrypt.compare(password, admin.password);
                } else {
                    valid = password === admin.password;

                    if (valid) {
                        const hash = await bcrypt.hash(password, 12);

                        connection.query(
                            "UPDATE admins SET password = ? WHERE mobile = ?",
                            [hash, mobile],
                            (updateErr) => {
                                if (updateErr) {
                                    console.error("Password migration failed:", updateErr.message);
                                }
                            }
                        );
                    }
                }
            } catch (error) {
                console.error(error.message);
                return res.status(500).send("Unable to log in.");
            }

            if (!valid) {
                return res.status(401).send("Invalid credentials.");
            }

            req.session.regenerate((sessionErr) => {
                if (sessionErr) {
                    console.error(sessionErr);
                    return res.status(500).send("Unable to start session.");
                }

                req.session.user = {
                    id: admin.mobile,
                    name: admin.name,
                    role: "admin"
                };

                req.session.save((saveErr) => {
                    if (saveErr) {
                        console.error(saveErr);
                        return res.status(500).send("Unable to start session.");
                    }

                    res.redirect("/admin-home");
                });
            });
        }
    );
});



app.get('/register',(req, res) =>{
    res.render('register');
})

app.post('/register', (req, res) => {
    const { name, email, mobile, password, confirmPassword} = req.body;
    if(password === confirmPassword){


        let q = `insert into admins(name,email,mobile,password) value (?)`
        try{
            connection.query(q,[[name,email,mobile,password]], (err, result) => {
                if(err) throw err;
                res.redirect('admin-home');
            })
        }
        catch(err) {
            console.log(err);
        }
    }
    else{
        res.send({error: 'password and confirm password does not match'})
    }
})



app.get('/admin-home', (req, res) => {
    const q = `SELECT * FROM orders ORDER BY created_at DESC`;

    connection.query(q, (err, result) => {
        if (err) {
            console.error('Error fetching orders:', err);
            return res.status(500).send('Unable to load orders');
        }

        res.render('adminHome', { orders: result });
    });
});


app.get('/order/:id/accept', (req, res) => {
    let id = req.params.id;
    console.log(id);

    let q = `update orders set response = 'Accepted' where id = "${id}"`;
    connection.query(q,(err, result) => {
        if(err){
            console.log(err);
            return;
        }
        res.redirect('/admin-home');
    } )
    
})
app.get('/order/:id/reject', (req, res) => {
    let id = req.params.id;
    console.log(id);

    let q = `update orders set response = 'Rejected' where id = "${id}"`;
    connection.query(q,(err, result) => {
        if(err){
            console.log(err);
            return;
        }
        res.redirect('/admin-home');
    } )
    
})
app.get('/order/:id/:orderId/cancel', (req, res) => {
    let {orderId, id} = req.params;
    console.log(id);

    let q = `update orders set response = 'Cancel' where id="${orderId}"`;
    connection.query(q,(err, result) => {
        if(err){
            console.log(err);
            return;
        }
        res.redirect(`/orders/${id}`)
    } )
})

app.get('/user-register',( req, res) => {
    res.render('userregister')
})


app.post("/user-register", async (req, res) => {
    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const mobile = String(req.body.mobile || "").trim();
    const address = String(req.body.address || "").trim();
    const password = String(req.body.password || "");
    const confirmPassword = String(req.body.confirmPassword || "");

    if (!name || !email || !mobile || !address || !password) {
        return res.status(400).send("All fields are required.");
    }

    if (password !== confirmPassword) {
        return res.status(400).render("invalidpass");
    }

    if (
        name.length > 100 ||
        email.length > 254 ||
        mobile.length > 20 ||
        address.length > 500 ||
        password.length < 0 ||
        password.length > 128
    ) {
        return res.status(400).send("Please check your submitted details.");
    }

    try {
        const hash = await bcrypt.hash(password, 12);
        const id = uuidv4();

        connection.query(
            `INSERT INTO users (name, mobile, email, address, id, password)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [name, mobile, email, address, id, hash],
            (err) => {
                if (err) {
                    if (err.code === "ER_DUP_ENTRY") {
                        return res.status(409).send(
                            "An account with these details may already exist."
                        );
                    }

                    console.error("Registration failed:", err.message);
                    return res.status(500).send("Unable to register.");
                }

                req.session.regenerate((sessionErr) => {
                    if (sessionErr) {
                        console.error(sessionErr);
                        return res.status(500).send("Account created. Please log in.");
                    }

                    req.session.user = { id, name, role: "user" };

                    req.session.save((saveErr) => {
                        if (saveErr) {
                            console.error(saveErr);
                            return res.status(500).send("Account created. Please log in.");
                        }

                        res.redirect(`/home/${encodeURIComponent(id)}`);
                    });
                });
            }
        );
    } catch (err) {
        console.error("Registration error:", err.message);
        res.status(500).send("Unable to register.");
    }
});





app.get('/addressinfo',(req, res) => {

})



app.get("/logout", (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error("Logout failed:", err.message);
            return res.status(500).send("Unable to log out.");
        }

        res.clearCookie("bitehub.sid", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax"
        });

        res.redirect("/home/112");
    });
});





app.get("/user-login", (req, res) => {
    if (req.session.user?.role === "user") {
        return res.redirect(`/home/${encodeURIComponent(req.session.user.id)}`);
    }

    res.render("userlogin");
});


app.post("/user-login", (req, res) => {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    if (!email || !password || email.length > 254 || password.length > 128) {
        return res.status(400).render("Invalid");
    }

    connection.query(
        "SELECT id, name, email, password FROM users WHERE email = ? LIMIT 1",
        [email],
        async (err, results) => {
            if (err) {
                console.error("User login failed:", err.message);
                return res.status(500).send("Unable to log in.");
            }

            if (!results.length) {
                return res.status(401).render("Invalid");
            }

            const user = results[0];
            let valid = false;

            try {
                if (/^\$2[aby]\$/.test(user.password)) {
                    valid = await bcrypt.compare(password, user.password);
                } else {
                    valid = password === user.password;

                    if (valid) {
                        const hash = await bcrypt.hash(password, 12);

                        connection.query(
                            "UPDATE users SET password = ? WHERE email = ?",
                            [hash, email],
                            (updateErr) => {
                                if (updateErr) {
                                    console.error("Password migration failed:", updateErr.message);
                                }
                            }
                        );
                    }
                }
            } catch (error) {
                console.error("Password verification failed:", error.message);
                return res.status(500).send("Unable to log in.");
            }

            if (!valid) {
                return res.status(401).render("Invalid");
            }

            // Generate an ID if the existing database record has NULL ID.
            if (!user.id) {
                user.id = uuidv4();

                connection.query(
                    "UPDATE users SET id = ? WHERE email = ?",
                    [user.id, email],
                    (updateErr, updateResult) => {
                        if (updateErr || updateResult.affectedRows === 0) {
                            console.error("User ID update failed:", updateErr?.message);
                            return res.status(500).send("Unable to log in.");
                        }

                        createUserSession();
                    }
                );
            } else {
                createUserSession();
            }

            function createUserSession() {
                req.session.regenerate((sessionErr) => {
                    if (sessionErr) {
                        console.error(sessionErr);
                        return res.status(500).send("Unable to start session.");
                    }

                    req.session.user = {
                        id: user.id,
                        name: user.name,
                        role: "user"
                    };

                    req.session.save((saveErr) => {
                        if (saveErr) {
                            console.error(saveErr);
                            return res.status(500).send("Unable to start session.");
                        }

                        console.log("User logged in:", user.id);

                        res.redirect(`/home/${user.id}`);
                    });
                });
            }
        }
    );
});



app.get('/orders/:id',(req, res) => {
    let id = req.params.id;
    
    let q = `select * from orders where userid="${id}"`
    try{
        connection.query(q, (err, result) => {
            // console.log(result);
            res.render('orders', {orders: result, currentPage: 'orders', id})
        })
    }
    catch(err){
        console.log(err);
        res.send("!!! Something went wronge !!!");
    }

})


// Cart Item Quantity Increase or Decrease
app.get('/dec/:item/:id', (req, res) => {
    const { item, id} = req.params;
    let q = `select quant from cart where item="${item}" AND id="${id}"`;
    connection.query(q, (err, result) => {
        if(err) {
            console.log(err);
            return;
        }
        
        if(result[0].quant !== 1) {
            let q = `update cart set quant=quant-1 where item="${item}" AND id="${id}"`;
            connection.query(q, (err, ress) => {
                if (err) {
                    console.log(err);
                    return res.status(500).send('Database error');
                }
                // console.log(ress);
            })
        }
        res.redirect(`/cart/${id}`);
        
    })
})
app.get('/inc/:item/:id', (req, res) => {
    const { item,id } = req.params;
    let q = `update cart set quant=quant+1 where item="${item}" AND id="${id}"`;
    connection.query(q, (err, ress) => {
        if (err) {
            console.log(err);
            return res.status(500).send('Database error');
        }
        // console.log(ress);
        res.redirect(`/cart/${id}`);
    })
})




// const nonVegFoods = [
//     ["Chicken Biryani", 250, "chicken_biryani.jpg", "Aromatic basmati rice cooked with tender chicken pieces and spices."],
//     ["Mutton Curry", 300, "mutton_curry.jpg", "Spicy and flavorful mutton curry cooked with traditional spices."],
//     ["Fish Fry", 200, "fish_fry.jpg", "Crispy fried fish served with lemon and onion rings."],
//     ["Prawn Masala", 350, "prawn_masala.jpg", "Juicy prawns cooked in a rich and spicy masala gravy."],
//     ["Egg Curry", 150, "egg_curry.jpg", "Boiled eggs cooked in a spicy and tangy curry sauce."],
//     ["Chicken Tikka", 280, "chicken_tikka.jpg", "Marinated chicken pieces grilled to perfection."],
//     ["Butter Chicken", 270, "butter_chicken.jpg", "Creamy and rich butter chicken cooked in a tomato-based gravy."],
//     ["Chicken Shawarma", 220, "chicken_shawarma.jpg", "Middle Eastern style chicken wrapped in pita bread."],
//     ["Goat Biryani", 300, "goat_biryani.jpg", "Fragrant biryani made with tender goat meat."],
//     ["Shrimp Scampi", 330, "shrimp_scampi.jpg", "Shrimp cooked in a garlic butter sauce."],
//     ["Salmon Teriyaki", 370, "salmon_teriyaki.jpg", "Grilled salmon glazed with teriyaki sauce."],
//     ["Chicken Alfredo", 260, "chicken_alfredo.jpg", "Pasta tossed in a creamy Alfredo sauce with chicken."],
//     ["BBQ Chicken Wings", 240, "bbq_chicken_wings.jpg", "Chicken wings coated in a tangy BBQ sauce."],
//     ["Beef Tacos", 200, "beef_tacos.jpg", "Soft tacos filled with seasoned beef and toppings."],
//     ["Chicken Quesadilla", 230, "chicken_quesadilla.jpg", "Grilled tortilla filled with chicken and cheese."],
//     ["Seafood Paella", 390, "seafood_paella.jpg", "Spanish rice dish with a mix of seafood."],
//     ["Lamb Rogan Josh", 340, "lamb_rogan_josh.jpg", "Kashmiri style lamb curry cooked with yogurt and spices."],
//     ["Chicken Korma", 280, "chicken_korma.jpg", "Chicken cooked in a creamy and mildly spiced sauce."],
//     ["Fish Curry", 220, "fish_curry.jpg", "Fish cooked in a tangy and spicy curry sauce."],
//     ["Mutton Biryani", 320, "mutton_biryani.jpg", "Basmati rice cooked with tender mutton pieces and spices."],
//     ["Chicken 65", 250, "chicken_65.jpg", "Spicy and crispy fried chicken pieces."],
//     ["Fish Tacos", 210, "fish_tacos.jpg", "Soft tacos filled with seasoned fish and toppings."],
//     ["Mutton Kebab", 300, "mutton_kebab.jpg", "Succulent mutton kebabs served with mint chutney."],
//     ["Chicken Curry", 240, "chicken_curry.jpg", "Chicken cooked in a spicy and flavorful curry sauce."]
// ];






// Insertion
// const cakes = [
//     ["Chocolate cake", 500, "chocolate_cake.jpeg", "Rich and moist chocolate cake topped with creamy chocolate frosting."],
//     ["Red velvet cake", 650, "red_velvet_cake.jpeg", "Classic red velvet cake with a hint of cocoa and cream cheese frosting."],
//     ["Blueberry cake", 700, "blueberry_cake.jpeg", "Soft and fluffy cake filled with fresh blueberries and topped with blueberry glaze."],
//     ["Fruit cake", 850, "fruit_cake.jpeg", "Delicious cake loaded with mixed fruits and nuts, perfect for celebrations."],
//     ["Pineapple cake", 640, "pineapple_cake.jpeg", "Light and refreshing pineapple cake with layers of pineapple filling."],
//     ["Rasmalai cake", 550, "rasmalai_cake.jpeg", "Fusion cake combining the flavors of traditional rasmalai and sponge cake."],
//     ["Almond cake", 780, "almond_cake.jpeg", "Moist almond cake with a nutty flavor and topped with sliced almonds."],
//     ["Nutella cake", 750, "nutella_cake.jpeg", "Decadent cake filled and frosted with creamy Nutella spread."],
//     ["Strawberry cake", 850, "strawberry_cake.jpeg", "Sweet and tangy strawberry cake with layers of strawberry filling and frosting."],
//     ["Lime cake", 600, "lime_cake.jpeg", "Zesty lime cake with a refreshing lime glaze, perfect for summer."]
// ];
// let q = `insert into cakes(name,price,img,des) values ?`;


// // q = `delete from milkshakes where name in("Beetroot juice", "Grape juice", "Guava juice", "Orange juice", "Papaya juice", "Pineapple juice", "Lime juice", "Sugarcane juice", "Lychee juice", "Apple juice")`;
// connection.query(q,[cakes],(err, result) => {
//     if(err) console.log(err);
//     console.log(result);
// })
