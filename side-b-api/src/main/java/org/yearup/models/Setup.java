package org.yearup.models;

import java.util.*;
import java.math.BigDecimal;
import org.yearup.models.*;
public enum Setup {
    TURNTABLE, OUTPUT, ACCESSORY, VINYL, OTHER;

    public static Setup type(Product p) {
        if (p.getCategoryId() == 1) return VINYL;
        if (p.getCategoryId() != 3) return OTHER;
        return switch (p.getProductId()) {
            case 41, 61, 62 -> TURNTABLE;
            case 42, 52 -> OUTPUT;
            case 43, 44, 49, 50, 53, 55, 63 -> ACCESSORY;
            default -> OTHER;
        };
    }

    public static boolean compatible(Collection<Product> products) {
        var selected = EnumSet.noneOf(Setup.class);
        products.forEach(p -> selected.add(type(p)));
        return selected.containsAll(EnumSet.of(TURNTABLE, OUTPUT, ACCESSORY, VINYL));
    }
}
