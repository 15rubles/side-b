package org.yearup.controllers;

import org.yearup.models.ShoppingCart;
import org.yearup.models.User;
import org.yearup.service.ShoppingCartService;
import org.yearup.service.UserService;

import java.security.Principal;


public class ShoppingCartController
{

    private ShoppingCartService shoppingCartService;
    private UserService userService;

    public ShoppingCart getCart(Principal principal)
    {

        String userName = principal.getName();

        User user = userService.getByUserName(userName);
        int userId = user.getId();

        return null;
    }









}
