package org.yearup;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.yearup.models.Order.Status;
import static org.junit.jupiter.api.Assertions.*;

class OrderTest {
    @ParameterizedTest
    @EnumSource(Status.class)
    void onlyAdjacentStepsAndEarlyCancellationsAreAllowed(Status source) {
        for (Status target : Status.values()) {
            boolean allowed = switch(source) {
                case PLACED -> target == Status.PROCESSING || target == Status.CANCELLED;
                case PROCESSING -> target == Status.PACKED || target == Status.CANCELLED;
                case PACKED -> target == Status.SHIPPED || target == Status.CANCELLED;
                case SHIPPED -> target == Status.DELIVERED;
                default -> false;
            };
            if (allowed) assertDoesNotThrow(() -> source.checkNext(target));
            else assertThrows(IllegalStateException.class, () -> source.checkNext(target));
        }
    }
}
